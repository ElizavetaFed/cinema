import { IMovie } from "../Data/interfaces";
import Popup from "./Popup";
import { useState } from "react";
import "../Styles/MovieInfo.css";
interface MovieInfoProps {
  film: IMovie;
}

export default function MovieInfo({ film }: MovieInfoProps) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <div>
      <div
        style={{ backgroundImage: `URL(${film.image})` }}
        className="movie-info"
      >
        <div className="movie-info__stats">
          <p className="movie-info__rate">{film.rating}</p>
          <p className="movie-info__author">{film.producer}</p>
          <p className="movie-info__genre">{film.genre}</p>
        </div>
        <div className="movie-info__content">
          <h1 className="movie-info__title">{film.title}</h1>
          <p className="movie-info__text">{film.description}</p>
        </div>
        <div className="movie-info__buttons">
          <button
            onClick={() => setIsOpen(true)}
            className="movie-info__buy-btn"
          >
            Купить билет
          </button>
        </div>

        {isOpen && <Popup film={film} onClose={() => setIsOpen(false)} />}
      </div>
    </div>
  );
}
3;
