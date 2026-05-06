import { useState, useEffect } from "react";
import type { IMovie } from "./Data/interfaces";
import Movie from "./components/Movie";
import { supabase } from "./supabase";
import MovieInfo from "./components/MovieInfo";
import Header from "./components/Header";
import "./styles/App.css";

export default function App() {
  const [movies, setMovies] = useState<IMovie[]>([]);
  const [filteredMovies, setFilteredMovies] = useState<IMovie[]>([]); // ← была пропущена запятая
  const [activeFilm, setActiveFilm] = useState<IMovie | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [selectedGenre, setSelectedGenre] = useState<string>("all");
  const [selectedRating, setSelectedRating] = useState<string>("all");
  const [genres, setGenres] = useState<string[]>([]);

  // Функция для получения числового рейтинга
  function getRatingValue(rating: any): number {
    if (rating === undefined || rating === null) return 0;
    if (typeof rating === "string") {
      const parsed = parseFloat(rating);
      return isNaN(parsed) ? 0 : parsed;
    }
    if (typeof rating === "number") return rating;
    return 0;
  }

  useEffect(() => {
    async function loadFilms() {
      setIsLoading(true);
      setError(null);

      try {
        const { data, error } = await supabase.from("KINO_Movies").select("*");

        if (error) {
          throw new Error(error.message);
        }

        if (data) {
          setMovies(data);
          setFilteredMovies(data);
          if (data.length > 0) {
            setActiveFilm(data[0]);
          }

          // Собираем уникальные жанры (исключаем null/undefined)
          const uniqueGenres = [
            ...new Set(data.map((movie) => movie.genre).filter(Boolean)),
          ];
          setGenres(uniqueGenres);
        }
      } catch (err) {
        console.error("Ошибка загрузки:", err);
        setError("Не удалось загрузить фильмы. Пожалуйста, обновите страницу.");
      } finally {
        setIsLoading(false);
      }
    }

    loadFilms();
  }, []);

  // Функция фильтрации
  useEffect(() => {
    let filtered = [...movies];

    // Фильтр по жанру
    if (selectedGenre !== "all") {
      filtered = filtered.filter((movie) => movie.genre === selectedGenre);
    }

    // Фильтр по рейтингу
    if (selectedRating !== "all") {
      const ratingValue = parseFloat(selectedRating);
      filtered = filtered.filter((movie) => {
        const movieRating = getRatingValue(movie.rating);
        return movieRating >= ratingValue;
      });
    }

    setFilteredMovies(filtered);

    // Если активный фильм отфильтровался, выбираем первый из отфильтрованных
    if (activeFilm && !filtered.some((m) => m.id === activeFilm.id)) {
      setActiveFilm(filtered[0] || null);
    }
  }, [selectedGenre, selectedRating, movies]);

  function handleClick(film: IMovie): void {
    setActiveFilm(film);
  }

  function resetFilters() {
    setSelectedGenre("all");
    setSelectedRating("all");
  }

  // Спиннер загрузки
  if (isLoading) {
    return (
      <div className="main">
        <Header />
        <div className="loading-container">
          <div className="spinner"></div>
          <p>Загрузка фильмов...</p>
        </div>
      </div>
    );
  }

  // Ошибка загрузки
  if (error) {
    return (
      <div className="main">
        <Header />
        <div className="error-container">
          <p className="error-message">{error}</p>
          <button
            onClick={() => window.location.reload()}
            className="retry-btn"
          >
            Попробовать снова
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="main">
      <Header />

      {/* Выбранный фильм (информация о фильме) */}
      {activeFilm ? <MovieInfo film={activeFilm} /> : <p>Выберите фильм</p>}

      {/* Блок фильтров - ПОД выбранным фильмом */}
      <div className="filters-container">
        <select
          className="filter-select"
          value={selectedGenre}
          onChange={(e) => setSelectedGenre(e.target.value)}
        >
          <option value="all">Все жанры</option>
          {genres.map((genre) => (
            <option key={genre} value={genre}>
              {genre}
            </option>
          ))}
        </select>

        <select
          className="filter-select"
          value={selectedRating}
          onChange={(e) => setSelectedRating(e.target.value)}
        >
          <option value="all">Любой рейтинг</option>
          <option value="9">⭐ 9+</option>
          <option value="8">⭐ 8+</option>
          <option value="7">⭐ 7+</option>
          <option value="6">⭐ 6+</option>
          <option value="5">⭐ 5+</option>
        </select>

        <button className="filter-reset" onClick={resetFilters}>
          Сбросить фильтры
        </button>

        <div className="films-count">
          Найдено: {filteredMovies.length} фильмов
        </div>
      </div>

      {/* Список фильмов */}
      <ul className="films-list">
        {filteredMovies.map((film) => {
          return (
            <li className="films-element" key={film.id}>
              <Movie
                title={film.title}
                image={film.image}
                onClick={() => {
                  handleClick(film);
                }}
              />
            </li>
          );
        })}
      </ul>

      {/* Если ничего не найдено */}
      {filteredMovies.length === 0 && (
        <div className="no-results">
          <p>😕 Фильмов не найдено</p>
          <button onClick={resetFilters}>Показать все фильмы</button>
        </div>
      )}
    </div>
  );
}
