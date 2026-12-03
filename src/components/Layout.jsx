import Brand from './Brand.jsx'

function Layout({ children }) {
  return (
    <main className="narrow">
      <h1><Brand /></h1>
      {children}
    </main>
  )
}

export default Layout
