import postgres from "postgres";
import type { Row } from "@libsql/client";
import type { Database, Statement } from "./db";

// Only application-owned SQL is passed here. User input is always bound separately.
function convert(query: string) {
  let n=0;
  return query
    .replace(/\?/g,()=>"$"+(++n))
    .replace(/\b(events|tiers|coupons|bookings|photo_files|photo_slots)\b/g,"frekvncy.$1")
    .replaceAll("datetime('now')","CURRENT_TIMESTAMP::text")
    .replaceAll("strftime('%Y-%m-%dT%H:%M:%fZ','now')", "to_char(now() AT TIME ZONE 'UTC', 'YYYY-MM-DD\"T\"HH24:MI:SS.MS\"Z\"')")
    .replace(/\bBLOB\b/g,"BYTEA")
    .replace(/\bLIKE\b/g,"ILIKE")
    .replace("substr(replace(replace(replace(phone,' ',''),'-',''),'+',''), -10)", "right(replace(replace(replace(phone,' ',''),'-',''),'+',''), 10)");
}

export function postgresDb(url:string): Database {
  const local = ["127.0.0.1","localhost","[::1]"].includes(new URL(url).hostname);
  const pool=postgres(url,{prepare:false,ssl:local?false:{rejectUnauthorized:true},max:local?1:5,idle_timeout:20,onnotice:()=>{}});
  const executor = (sql: postgres.ISql) => async (statement:Statement) => {
    const {sql:text,args=[]}=typeof statement==="string"?{sql:statement}:statement;
    if (!Array.isArray(args)) throw new Error("Expected positional parameters");
    const values=args.map(arg=>arg instanceof ArrayBuffer ? Buffer.from(arg) : arg);
    const data=await sql.unsafe(convert(text),values as postgres.ParameterOrJSON<never>[]);
    return {rows:Array.from(data) as unknown as Row[]};
  };
  return {
    execute:executor(pool),
    async batch(stmts) {
      await pool.begin(async tx=>{
        await tx.unsafe("CREATE SCHEMA IF NOT EXISTS frekvncy");
        await tx.unsafe("REVOKE ALL ON SCHEMA frekvncy FROM PUBLIC");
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
