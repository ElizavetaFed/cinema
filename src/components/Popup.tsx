import { useState, useEffect } from "react";
import { IMovie } from "../Data/interfaces";
import "../Styles/Popup.css";
import { supabase } from "../supabase";

interface PopupProps {
  film: IMovie | null;
  onClose: () => void;
}

type Seat = {
  row: number;
  seat: number;
};

type DateTime = {
  date: string;
  time: string;
};

export default function Popup({ film, onClose }: PopupProps) {
  const [popupStep, setPopupStep] = useState(1);
  const [dateTime, setDatetime] = useState<DateTime[]>([]);
  const [phone, setPhone] = useState("");
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [filmDate, setFilmDate] = useState<DateTime | null>(null);
  const [selectedSeats, setSelectedSeats] = useState<Seat[]>([]);
  const seatsPlan = Array.from({ length: 5 }, () =>
    Array.from({ length: 5 }, () => false),
  );
  const [occupiedSeats, setOccupiedSeats] = useState<Seat[]>([]);

  // Добавьте после других useState
  const [timeLeft, setTimeLeft] = useState(600); // 600 секунд = 10 минут
  const [timerActive, setTimerActive] = useState(false);

  // Функция форматирования времени (секунды -> мм:сс)
  function formatTime(seconds: number): string {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  }

  // Эффект для таймера
  useEffect(() => {
    if (!timerActive) return;

    if (timeLeft <= 0) {
      // Время вышло
      alert("⏰ Время бронирования истекло! Пожалуйста, начните заново.");
      onClose(); // Закрываем попап
      return;
    }

    const timer = setInterval(() => {
      setTimeLeft((prev) => prev - 1);
    }, 1000);

    return () => clearInterval(timer);
  }, [timerActive, timeLeft, onClose]);

  // Запускаем таймер при переходе на шаг 5
  useEffect(() => {
    if (popupStep === 5) {
      setTimerActive(true);
    } else {
      setTimerActive(false);
      setTimeLeft(600); // Сбрасываем время при выходе с шага 5
    }
  }, [popupStep]);

  // Функция валидации телефона
  function isValidPhone(phone: string): boolean {
    const cleanPhone = phone.replace(/[\s\-\(\)\+]/g, "");
    const digitsOnly = cleanPhone.replace(/\D/g, "");
    return digitsOnly.length >= 10 && digitsOnly.length <= 11;
  }

  // Общая функция валидации перед переходом на следующий шаг
  function validateAndNextStep() {
    // Шаг 1: проверка выбора сеанса
    if (popupStep === 1 && !filmDate) {
      setError("❌ Пожалуйста, выберите дату и время сеанса");
      return;
    }

    // Шаг 2: проверка выбора мест
    if (popupStep === 2 && selectedSeats.length === 0) {
      setError("❌ Пожалуйста, выберите хотя бы одно место");
      return;
    }

    // Шаг 4: проверка контактных данных
    if (popupStep === 4) {
      if (!phone.trim()) {
        setError("❌ Пожалуйста, введите номер телефона");
        return;
      }
      if (!isValidPhone(phone)) {
        setError("❌ Введите корректный номер телефона (10-11 цифр)");
        return;
      }
      if (!name.trim()) {
        setError("❌ Пожалуйста, введите ваше имя");
        return;
      }
      if (name.trim().length < 2) {
        setError("❌ Имя должно содержать хотя бы 2 символа");
        return;
      }
    }

    // Если все проверки пройдены
    setError("");
    setPopupStep((prev) => prev + 1);
  }

  // Загружаем занятые места при выборе даты/времени
  useEffect(() => {
    if (!film || !filmDate) return;

    async function loadOccupiedSeats() {
      const { data, error } = await supabase
        .from("KINO_orders")
        .select("row, column")
        .eq("film", film?.title)
        .eq("day", filmDate?.date)
        .eq("time", filmDate?.time);

      if (error) {
        console.error("Ошибка загрузки занятых мест:", error);
        return;
      }

      if (data) {
        const occupied = data.map((seat) => ({
          row: seat.row - 1,
          seat: seat.column - 1,
        }));
        setOccupiedSeats(occupied);
      }
    }

    loadOccupiedSeats();
  }, [film, filmDate]);

  function toggleSeat(row: number, seat: number) {
    const isOccupied = occupiedSeats.some(
      (s) => s.row === row && s.seat === seat,
    );

    if (isOccupied) {
      setError("❌ Это место уже занято!");
      return;
    }

    setError("");

    setSelectedSeats((prev) => {
      const exists = prev.find((s) => s.row === row && s.seat === seat);

      if (exists) {
        return prev.filter((s) => !(s.row === row && s.seat === seat));
      } else {
        return [...prev, { row, seat }];
      }
    });
  }

  useEffect(() => {
    if (!film) return;
    async function loadSchedule() {
      try {
        if (!film?.id) {
          console.log("Нет ID фильма");
          return;
        }

        const { data, error } = await supabase
          .from("KINO_Schedule")
          .select("date, time")
          .eq("filmId", film.id);

        if (error) {
          console.error("Ошибка загрузки:", error);
          return;
        }

        if (data) {
          const formattedData = data.map((item) => ({
            date: item.date,
            time: item.time.substring(0, 5), // убираем секунды
          }));
          setDatetime(formattedData);
        }
      } catch (err) {
        console.error("Ошибка:", err);
      }
    }

    loadSchedule();
  }, [film]);

  function nextStep() {
    validateAndNextStep();
  }

  function prevStep() {
    setError("");
    setPopupStep((prev) => prev - 1);
  }

  async function sendOrder() {
    // Финальная валидация перед отправкой
    if (!phone || !name) {
      setError("❌ Заполните телефон и имя");
      return;
    }

    if (!isValidPhone(phone)) {
      setError("❌ Введите корректный номер телефона");
      return;
    }

    if (selectedSeats.length === 0) {
      setError("❌ Выберите места");
      return;
    }

    if (!filmDate) {
      setError("❌ Выберите дату и время");
      return;
    }

    setIsLoading(true);
    setError("");

    try {
      const orders = selectedSeats.map((seat) => ({
        film: film?.title || null,
        day: filmDate?.date || null,
        time: filmDate?.time || null,
        price: film?.price ? Number(film.price) : null,
        row: Number(seat.row + 1),
        column: Number(seat.seat + 1),
        phone: phone ? Number(phone) : null,
        name: name || null,
      }));

      const { error } = await supabase
        .from("KINO_orders")
        .insert(orders)
        .select();

      if (error) {
        console.error("Ошибка Supabase:", error);
        setError(`❌ Ошибка: ${error.message}`);
        return;
      }

      alert(`✅ ${selectedSeats.length} билет(ов) успешно забронирован(о)!`);
      onClose();

      setSelectedSeats([]);
      setPhone("");
      setName("");
      setPopupStep(1);
    } catch (err) {
      console.error("Неожиданная ошибка:", err);
      setError("❌ Произошла ошибка при бронировании");
    } finally {
      setIsLoading(false);
    }
  }

  let content = null;

  // ================= STEP 1 =================
  if (popupStep === 1) {
    content = (
      <div className="popup-step">
        <div className="step-header">
          <span className="step-number">1</span>
          <h2>Выберите сеанс</h2>
        </div>

        <div className="movie-info__stats">
          <span className="stat-badge">⭐ {film?.rating}</span>
          <span className="stat-badge">🎬 {film?.producer}</span>
          <span className="stat-badge">🎭 {film?.genre}</span>
        </div>

        <div className="movie-info__content">
          <h1>{film?.title}</h1>
          <p>{film?.shortDescription}</p>
        </div>

        <div className="film-shedule">
          <h3>Доступные сеансы:</h3>
          <div className="schedule-grid">
            {dateTime.map((dt, index) => (
              <button
                key={index}
                onClick={() => {
                  setFilmDate({ date: dt.date, time: dt.time });
                  setError("");
                }}
                className={`raspBlock ${filmDate?.date === dt.date && filmDate?.time === dt.time ? "active" : ""}`}
              >
                <span className="date">{dt.date}</span>
                <span className="time">{dt.time}</span>
              </button>
            ))}
          </div>
        </div>

        {error && <p className="error-text">{error}</p>}

        <button className="popup-next" onClick={nextStep}>
          Далее →
        </button>
      </div>
    );
  }

  // ================= STEP 2 =================
  if (popupStep === 2) {
    content = (
      <div className="popup-step">
        <button className="popup-back" onClick={prevStep}>
          ← Назад
        </button>

        <div className="step-header">
          <span className="step-number">2</span>
          <h2>Выберите места</h2>
        </div>

        <div className="seat-legend">
          <div className="legend-item">
            <div className="legend-color free"></div>
            <span>Свободно</span>
          </div>
          <div className="legend-item">
            <div className="legend-color selected"></div>
            <span>Выбрано</span>
          </div>
          <div className="legend-item">
            <div className="legend-color occupied"></div>
            <span>Занято</span>
          </div>
        </div>

        <div className="screen">🎬 ЭКРАН</div>

        <div className="hall">
          {seatsPlan.map((row, rowIndex) => (
            <div className="seat-row" key={rowIndex}>
              <div className="seat-row-label">{rowIndex + 1}</div>

              <div className="seat-group">
                {row.map((_, seatIndex) => {
                  const selected = selectedSeats.find(
                    (s) => s.row === rowIndex && s.seat === seatIndex,
                  );

                  const isOccupied = occupiedSeats.some(
                    (s) => s.row === rowIndex && s.seat === seatIndex,
                  );

                  return (
                    <button
                      key={seatIndex}
                      className={`seat 
                      ${selected ? "selected" : ""} 
                      ${isOccupied ? "occupied" : ""}
                    `}
                      onClick={() => toggleSeat(rowIndex, seatIndex)}
                      disabled={isOccupied}
                    >
                      {seatIndex + 1}
                    </button>
                  );
                })}
              </div>
            </div>
          ))}
        </div>

        <div className="selected-info">
          Выбрано мест: <strong>{selectedSeats.length}</strong>
        </div>

        {error && <p className="error-text">{error}</p>}

        <button className="popup-next" onClick={nextStep}>
          Далее →
        </button>
      </div>
    );
  }

  // ================= STEP 3 =================
  if (popupStep === 3) {
    content = (
      <div className="popup-step">
        <button className="popup-back" onClick={prevStep}>
          ← Назад
        </button>

        <div className="step-header">
          <span className="step-number">3</span>
          <h2>Ваши билеты</h2>
        </div>

        <div className="tickets-list">
          {selectedSeats.map((seat, index) => (
            <div className="ticket-card" key={index}>
              <div className="ticket-movie">{film?.title}</div>
              <div className="ticket-datetime">
                {filmDate?.date} {filmDate?.time}
              </div>
              <div className="ticket-seat">
                Ряд {seat.row + 1}, Место {seat.seat + 1}
              </div>
              <div className="ticket-price">{film?.price} ₽</div>
            </div>
          ))}
        </div>

        <div className="total-price">
          Итого: {(Number(film?.price) || 0) * selectedSeats.length} ₽
        </div>

        {error && <p className="error-text">{error}</p>}

        <button className="popup-next" onClick={nextStep}>
          Далее →
        </button>
      </div>
    );
  }

  // ================= STEP 4 =================
  if (popupStep === 4) {
    content = (
      <div className="popup-step">
        <button className="popup-back" onClick={prevStep}>
          ← Назад
        </button>

        <div className="step-header">
          <span className="step-number">4</span>
          <h2>Контактные данные</h2>
        </div>

        <div className="form-group">
          <label>📞 Телефон</label>
          <input
            type="tel"
            value={phone}
            onChange={(e) => {
              setPhone(e.target.value);
              setError("");
            }}
            placeholder="+7 (999) 123-45-67"
            className="form-input"
          />
        </div>

        <div className="form-group">
          <label>👤 Имя</label>
          <input
            value={name}
            onChange={(e) => {
              setName(e.target.value);
              setError("");
            }}
            placeholder="Ваше имя"
            className="form-input"
          />
        </div>

        {error && <p className="error-text">{error}</p>}

        <button className="popup-next" onClick={nextStep}>
          Далее →
        </button>
      </div>
    );
  }

  // ================= STEP 5 =================
  if (popupStep === 5) {
    content = (
      <div className="popup-step">
        <button className="popup-back" onClick={prevStep}>
          ← Назад
        </button>

        <div className="step-header">
          <span className="step-number">5</span>
          <h2>Подтверждение заказа</h2>
        </div>
        <div className={`timer ${timeLeft <= 60 ? "timer-warning" : ""}`}>
          ⏱️ Осталось времени: {formatTime(timeLeft)}
        </div>

        <div className="final-card">
          <div className="final-row">
            <span className="label">Фильм:</span>
            <span className="value">{film?.title}</span>
          </div>
          <div className="final-row">
            <span className="label">Дата:</span>
            <span className="value">{filmDate?.date}</span>
          </div>
          <div className="final-row">
            <span className="label">Время:</span>
            <span className="value">{filmDate?.time}</span>
          </div>

          <div className="final-seats">
            <span className="label">Места:</span>
            <div className="seats-list">
              {selectedSeats.map((seat) => (
                <span key={`${seat.row}-${seat.seat}`} className="seat-badge">
                  {seat.row + 1} ряд / {seat.seat + 1} место
                </span>
              ))}
            </div>
          </div>

          <hr />

          <div className="final-row">
            <span className="label">Телефон:</span>
            <span className="value">{phone}</span>
          </div>
          <div className="final-row">
            <span className="label">Имя:</span>
            <span className="value">{name}</span>
          </div>

          <div className="final-total">
            Итого: {(Number(film?.price) || 0) * selectedSeats.length} ₽
          </div>
        </div>

        {error && <p className="error-text">{error}</p>}

        <button className="popup-next" onClick={sendOrder} disabled={isLoading}>
          {isLoading ? "Обработка..." : "Подтвердить заказ ✅"}
        </button>
      </div>
    );
  }

  return (
    <div className="popup-overlay" onClick={onClose}>
      <div className="popup" onClick={(e) => e.stopPropagation()}>
        <button onClick={onClose} className="popup-close">
          ✕
        </button>
        {content}
      </div>
    </div>
  );
}
