function VolunteerPoints({ profile }) {
    const points = Number(profile?.totalPoints) || 0;

    let level;
    let nextPoints;
    let progress;
    let activeLevelIndex;

    if (points < 200) {
        level = 'Новичок';
        nextPoints = 200 - points;
        progress = points / 200 * 33.333;
        activeLevelIndex = 0;
    } else if (points < 600) {
        level = 'Активист';
        nextPoints = 600 - points;
        progress = 33.333 + (points - 200) / 400 * 33.334;
        activeLevelIndex = 1;
    } else if (points < 1200) {
        level = 'Мастер';
        nextPoints = 1200 - points;
        progress = 66.667 + (points - 600) / 600 * 33.333;
        activeLevelIndex = 2;
    } else {
        level = 'Эксперт';
        nextPoints = null;
        progress = 100;
        activeLevelIndex = 3;
    }

    const labels = ['Новичок', 'Активист', 'Мастер', 'Эксперт'];
    const numbers = [0, 200, 600, 1200];

    return (
        <div className="volunteer-points">
            <h3 className="my-events-points">
                Сумма баллов: <span>{points}</span>
            </h3>

            <div className="my-point-text">
                <div className="points-row">
                    <p>Уровень волонтера:</p>
                    <span>{level}</span>
                </div>

                <div className="points-row">
                    <p>До следующего уровня:</p>
                    <span>
                        {nextPoints === null
                            ? 'Максимальный уровень'
                            : nextPoints}
                    </span>
                </div>
            </div>

            <div className="points-scale">
                <div className="points-scale-labels">
                    {numbers.map((number, index) => (
                        <span
                            key={number}
                            className={index <= activeLevelIndex ? 'active' : ''}
                        >
                            {number}
                        </span>
                    ))}
                </div>

                <div className="points-scale-track">
                    <div
                        className="points-scale-fill"
                        style={{ '--progress': progress / 100 }}
                    />
                    <div
                        className="points-scale-marker"
                        style={{ '--progress': progress / 100 }}
                    />
                    <div className="points-scale-divider points-scale-divider-1" />
                    <div className="points-scale-divider points-scale-divider-2" />
                </div>

                <div className="points-scale-levels">
                    {labels.map((label, index) => (
                        <span
                            key={label}
                            className={index <= activeLevelIndex ? 'active' : ''}
                        >
                            {label}
                        </span>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default VolunteerPoints;
