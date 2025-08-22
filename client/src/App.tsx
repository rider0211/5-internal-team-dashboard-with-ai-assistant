import Dashboard from "./src/components/Dashboard"
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

export default function App() {
  return (
    <>
      <Dashboard />
      <ToastContainer position="bottom-right" theme="dark" autoClose={2500} newestOnTop />
    </>
  )
}