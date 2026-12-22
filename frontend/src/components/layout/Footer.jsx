function Footer() {
    return (
        <footer className="site-footer-index">
            <div className="footer-inner">
                <div className="footer-contaner">
                    <div className="footer-logo">
                        <a
                            href="https://tpu.ru/"
                            aria-label="Томский политехнический университет"
                        >
                            <img
                                src="images/TPU_logo_bel_(2).png"
                                alt=""
                                className="footer-logo-img"
                            />
                        </a>
                        <div className="footer-texts">
                            <p>
                                © 2026 Национальный исследовательский Томский
                                <br />
                                политехнический университет
                            </p>
                            <p>
                                При использовании материалов активная ссылка
                                <br />
                                на источник обязательна
                            </p>
                            <p>
                                Нашли ошибку? Напишите нам:{' '}
                                <a href="mailto:kmt7@tpu.ru">kmt7@tpu.ru</a>
                            </p>
                        </div>
                    </div>
                    <div className="footer-columns">
                        <div className="footer-column1">
                            <h3>
                                <span>Контакты команды</span>
                            </h3>
                            <p>
                                <span>Екатерина Бабинцева</span>
                                <br />
                                Руководитель
                                <br />
                                <span>
                                    +7 (902) 531-91-75
                                    <br />
                                    eib24@tpu.ru
                                </span>
                            </p>
                            <p>
                                <span>София Иващенко</span>
                                <br />
                                Куратор направления "ХВОСТ"
                                <br />
                                <span>
                                    +7 (983) 103-34-81
                                    <br />
                                    sai11@tpu.ru
                                </span>
                            </p>
                        </div>
                        <div className="footer-column2">
                            <h3>Контакты команды</h3>
                            <p>
                                <span>Софья Тумасова</span>
                                <br />
                                Менеджер социальных сетей
                                <br />
                                <span>
                                    +7 (902) 959-85-66
                                    <br />
                                    syt6@tpu.ru
                                </span>
                            </p>
                            <p>
                                <span>Максим Функ</span>
                                <br />
                                Фотограф
                                <br />
                                <span>
                                    +7 (950) 583-70-37
                                    <br />
                                    mef6@tpu.ru
                                </span>
                            </p>
                        </div>
                        <div className="footer-column3">
                            <h3>Контакты команды</h3>
                            <p>
                                <span>Ксюша Трифонова</span>
                                <br />
                                Дизайнер
                                <br />
                                <span>
                                    +7 (908) 796-28-75
                                    <br />
                                    kat29@tpu.ru
                                </span>
                            </p>
                        </div>
                        <div className="footer-column1">
                            <h3>Остались вопросы?</h3>
                            <a
                                href="https://vk.ru/im?sel=-2713603"
                                className="footer-button"
                            >
                                <img src="images/VK.svg" alt="Иконка ВК" />
                                <span>Написать в ВК</span>
                            </a>
                        </div>
                    </div>
                </div>

                <div className="footer-VK">
                    <a href="https://vk.ru/votpu">
                        <img src="images/WK.svg" alt="Иконка вк" />
                    </a>
                </div>
            </div>
            <div className="footer-vector">
                <img src="images/Vector_O.svg" alt="Вектор" />
            </div>
        </footer>
    );
}

export default Footer;
