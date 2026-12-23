import Mystic from "./mystic";

// The lead of the site: an original 3D mystic. Drag him to turn him round.
export default function Character({ lead, className = "", children }) {
  return (
    <div className={`aspect-[896/1200] cursor-grab touch-pan-y select-none active:cursor-grabbing ${className}`}>
      <Mystic alt="Anime mystic in a tall top hat and long black coat, with one amber eye and a glowing brass monocle" lead={lead} />
      {children}
    </div>
  );
}
