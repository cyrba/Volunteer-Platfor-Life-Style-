
function RecentPoints({ transactions }) {
    const recentTransactions = [...(transactions || [])]
        .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
        .slice(0, 4);

    function formatDate(value) {
        if (!value) return '—';

        const date = new Date(value);

        if (Number.isNaN(date.getTime())) return '—';

        return date.toLocaleDateString('ru-RU');
    }

    return (
        <div className="last-points">
            <h3 className="my-events-points">Последние начисления</h3>

            <div className="recent-points-list">
                {recentTransactions.length === 0 ? (
                    <p className="no-points">Начислений пока нет</p>
                ) : (
                    recentTransactions.map((transaction, index) => (
                        <div className="recent-point-item" key={`${transaction.createdAt}-${index}`}>
                            <span className="recent-point-date">
                                {formatDate(transaction.createdAt)}
                            </span>

                            <span className="recent-point-title">
                                {transaction.eventTitle}
                            </span>

                            <div className="recent-point-amount">
                                <span>
                                    {transaction.amount > 0
                                        ? `+${transaction.amount}`
                                        : transaction.amount}
                                </span>

                                <img
                                    className="recent-point-star"
                                    src="images/star.svg"
                                    alt="Баллы"
                                />
                            </div>
                        </div>
                    ))
                )}
            </div>
        </div>
    );
}

export default RecentPoints;