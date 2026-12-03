function Card({ title, onSubmit, children }) {
  return (
    <form className="card" onSubmit={onSubmit}>
      <h2>{title}</h2>
      {children}
    </form>
  )
}

export default Card
