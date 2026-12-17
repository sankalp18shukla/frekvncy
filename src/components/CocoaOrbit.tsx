import OrbitText from "./OrbitText";


/**
 * A hand reaching in from the right edge of the screen with a glass of red wine,
 * and two rings of words turning around the glass on crossing axes.
 */
export default function CocoaOrbit({ text, second,image }: { text: string; second: string; image:string }) {
  return (
    <div className="toast-art">
      <OrbitText
        rings={[
          { text, radius: 255, size: 24, tilt: -14, roll: -7, seconds: 28 },
          { text: second, radius: 172, size: 19, tilt: 12, roll: -8, seconds: 19, reverse: true, className: "small" },
        ]}
      >
        <div className="toast-box">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="toast-photo" src={image} alt="A hand in a cream knit sleeve raising a glass of red wine" />

        </div>
      </OrbitText>
    </div>
  );
}
