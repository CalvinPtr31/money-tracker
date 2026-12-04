import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'

const TOPICS = [
  ['Saldo total', 'Tekan "Atur saldo" untuk mengisi uang yang kamu pegang. Transaksi setelah itu menambah atau mengurangi saldo. Ikon mata menyamarkan semua nominal.'],
  ['Kantong', 'Kantong memisahkan uang untuk keperluan tertentu. Saldo total tidak berubah saat uang dipindahkan. Kantong Pribadi adalah sisa uang yang bebas dipakai.'],
  ['Target', 'Buat target dengan harga, lalu tekan "Nabung". Setelah penuh, tekan "Selesaikan": uang kembali ke Pribadi, lalu catat pembeliannya sebagai pengeluaran.'],
  ['Transaksi', 'Tambah lewat tombol "Tambah transaksi". Ubah atau hapus lewat tombol titik tiga di halaman Transaksi.'],
  ['Asisten', 'Asisten menjawab pertanyaan tentang saldo dan pengeluaran, dan mengisi formulir dari kalimat seperti "kemarin makan siang 25rb". Bisa juga disuruh, misalnya "pindahkan 50rb ke Uang saku" atau "buat kantong Kos", setelah kamu menekan Konfirmasi. Bukan AI: hanya paham pola tertentu, dan transaksi tersimpan setelah kamu menekan Simpan. Lewat "Atur jatah harian", pilih kantong, tanggal akhir, dan jatah per hari (kosongkan agar dibagi otomatis).'],
  ['Export PDF', 'Di halaman Transaksi, atur filter bila perlu, tekan "Export PDF", lalu pilih "Simpan sebagai PDF".'],
]

function Help() {
  return (
    <>
      <Link to="/profil" className="back">
        <Icon name="left" /> Kembali
      </Link>
      <h1>Bantuan</h1>
      {TOPICS.map(([title, text]) => (
        <section key={title} className="panel">
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
    </>
  )
}

export default Help
