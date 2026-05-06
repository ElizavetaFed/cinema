interface MovieProps {
  title: string;
  image: string;
  onClick: () => void;
}
import "../Styles/Movie.css";

export default function Movie({ title, image, onClick }: MovieProps) {
  return (
    <div className="film" onClick={onClick}>
      <img className="film_image" src={image}></img>
      <h2 className="film_title">{title}</h2>
    </div>
  );
}
