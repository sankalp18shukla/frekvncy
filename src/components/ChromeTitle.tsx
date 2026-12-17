import Star from "./Star";

/**
 * Poster title in gold foil: the lead-in words in script, the last word in spaced capitals,
 * with a slow-turning star on the last letter.
 */
type ChromeTitleProps = {
  title: string;
  as?: "h1" | "h2";
  className?: string;
  showStar?: boolean;
};

export default function ChromeTitle({ title, as: Tag = "h1", className = "", showStar = true }: ChromeTitleProps) {
  const words = title.trim().split(/\s+/);
  const split = words.length >= 3;
  const lead = split ? words.slice(0, -1).join(" ") : "";
  const main = split ? words[words.length - 1] : title;
  return (
    <Tag className={`chrome-title ${className}`}>
      {lead && <span className="lead gold">{lead}</span>}
      <span className={`poster-caps gold${main.length > 10 ? " long" : ""}`}>
        {main}
        {showStar && (
          <span className="star-anchor y-tip" aria-hidden="true">
            <Star style={{ ["--s" as string]: "clamp(40px, 5vw, 84px)" }} />
          </span>
        )}
      </span>
    </Tag>
  );
}
