import postgres from "postgres";
import type { Row } from "@libsql/client";
import type { Database, Statement } from "./db";

// Supabase Root 2021 CA, published at
// https://supabase-downloads.s3-ap-southeast-1.amazonaws.com/prod/ssl/prod-ca-2021.crt
const supabaseRoot = `-----BEGIN CERTIFICATE-----
MIIDxDCCAqygAwIBAgIUbLxMod62P2ktCiAkxnKJwtE9VPYwDQYJKoZIhvcNAQEL
BQAwazELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5l
dyBDYXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJh
c2UgUm9vdCAyMDIxIENBMB4XDTIxMDQyODEwNTY1M1oXDTMxMDQyNjEwNTY1M1ow
azELMAkGA1UEBhMCVVMxEDAOBgNVBAgMB0RlbHdhcmUxEzARBgNVBAcMCk5ldyBD
YXN0bGUxFTATBgNVBAoMDFN1cGFiYXNlIEluYzEeMBwGA1UEAwwVU3VwYWJhc2Ug
Um9vdCAyMDIxIENBMIIBIjANBgkqhkiG9w0BAQEFAAOCAQ8AMIIBCgKCAQEAqQXW
QyHOB+qR2GJobCq/CBmQ40G0oDmCC3mzVnn8sv4XNeWtE5XcEL0uVih7Jo4Dkx1Q
DmGHBH1zDfgs2qXiLb6xpw/CKQPypZW1JssOTMIfQppNQ87K75Ya0p25Y3ePS2t2
GtvHxNjUV6kjOZjEn2yWEcBdpOVCUYBVFBNMB4YBHkNRDa/+S4uywAoaTWnCJLUi
cvTlHmMw6xSQQn1UfRQHk50DMCEJ7Cy1RxrZJrkXXRP3LqQL2ijJ6F4yMfh+Gyb4
O4XajoVj/+R4GwywKYrrS8PrSNtwxr5StlQO8zIQUSMiq26wM8mgELFlS/32Uclt
NaQ1xBRizkzpZct9DwIDAQABo2AwXjALBgNVHQ8EBAMCAQYwHQYDVR0OBBYEFKjX
uXY32CztkhImng4yJNUtaUYsMB8GA1UdIwQYMBaAFKjXuXY32CztkhImng4yJNUt
aUYsMA8GA1UdEwEB/wQFMAMBAf8wDQYJKoZIhvcNAQELBQADggEBAB8spzNn+4VU
tVxbdMaX+39Z50sc7uATmus16jmmHjhIHz+l/9GlJ5KqAMOx26mPZgfzG7oneL2b
VW+WgYUkTT3XEPFWnTp2RJwQao8/tYPXWEJDc0WVQHrpmnWOFKU/d3MqBgBm5y+6
jB81TU/RG2rVerPDWP+1MMcNNy0491CTL5XQZ7JfDJJ9CCmXSdtTl4uUQnSuv/Qx
Cea13BX2ZgJc7Au30vihLhub52De4P/4gonKsNHYdbWjg7OWKwNv/zitGDVDB9Y2
CMTyZKG3XEu5Ghl1LEnI3QmEKsqaCLv12BnVjbkSeZsMnevJPs1Ye6TjjJwdik5P
o/bKiIz+Fq8=
-----END CERTIFICATE-----`;

// Only application-owned SQL is passed here. User input is always bound separately.
function convert(query: string) {
  let n=0;
  return query
    .replace(/\?/g,()=>"$"+(++n))
    .replace(/\b(events|tiers|coupons|bookings|photo_files|photo_slots|scanner_limits)\b/g,"frekvncy.$1")
    .replaceAll("datetime('now')","CURRENT_TIMESTAMP::text")
    .replaceAll("strftime('%Y-%m-%dT%H:%M:%fZ','now')", "to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')")
    .replace(/\bBLOB\b/g,"BYTEA")
    .replace(/\bLIKE\b/g,"ILIKE")
    .replace("substr(replace(replace(replace(phone,' ',''),'-',''),'+',''), -10)", "right(replace(replace(replace(phone,' ',''),'-',''),'+',''), 10)");
}

export function postgresDb(url:string): Database {
  const local = ["127.0.0.1","localhost","[::1]"].includes(new URL(url).hostname);
  const managed = new URL(url).hostname.endsWith(".pooler.supabase.com");
  const pool = postgres(url, {
    prepare: false,
    ssl: local ? false : { rejectUnauthorized: true, ca: managed ? supabaseRoot : undefined },
    max: local ? 1 : 5,
    idle_timeout: 20,
    connect_timeout: 10,
    onnotice: () => {},
  });
  const executor = (sql: postgres.ISql) => async (statement:Statement) => {
    const {sql:text,args=[]}=typeof statement==="string"?{sql:statement}:statement;
    if (!Array.isArray(args)) throw new Error("Expected positional parameters");
    const values=args.map(arg=>arg instanceof ArrayBuffer ? Buffer.from(arg) : arg);
    const data=await sql.unsafe(convert(text),values as postgres.ParameterOrJSON<never>[]);
    return {rows:Array.from(data) as unknown as Row[]};
  };
  return {
    migrated: managed,
    execute:executor(pool),
    async batch(stmts) {
      await pool.begin(async tx=>{
        if (!managed) {
          await tx.unsafe("CREATE SCHEMA IF NOT EXISTS frekvncy");
          await tx.unsafe("REVOKE ALL ON SCHEMA frekvncy FROM PUBLIC");
        }
        for(const stmt of stmts) await executor(tx)(stmt);
      });
    },
    async transaction() {
      const tx=await pool.reserve();
      let done=false;
      async function finish(command:"COMMIT"|"ROLLBACK") {
        if(done) return;
        done=true;
        try { await tx.unsafe(command); } finally { tx.release(); }
      }
      try {
        await tx.unsafe("BEGIN");
        // Serialize the inventory check and reservation across all app instances.
        await tx.unsafe("SELECT pg_advisory_xact_lock(1743409918)");
      } catch (err) {
        await finish("ROLLBACK");
        throw err;
      }
      return { execute:executor(tx), commit:()=>finish("COMMIT"), rollback:()=>finish("ROLLBACK") };
    },
  };
}
