import styles from "./TarjetaPrenda.module.css";

export default function TarjetaPrenda({ prenda, onApartar }) {
  return (
    <main className={styles.pantalla}>
      <header className={styles.encabezado}>
        <span className={styles.marca}>Aparta</span>
        <span className={styles.suave}>Muestra</span>
      </header>

      <div className={styles.marco}>
        <img className={styles.foto} src={prenda.foto} alt={prenda.nombre} />
      </div>

      <section className={styles.detalle}>
        <div className={styles.fila}>
          <h1 className={styles.titulo}>{prenda.nombre}</h1>
          <span className={styles.titulo}>${prenda.precio}</span>
        </div>
        <div className={`${styles.fila} ${styles.talla}`}>
          <span>Talla {prenda.talla}</span>
          <span>MXN</span>
        </div>
        <button type="button" className={styles.boton} onClick={onApartar}>
          Apartar con ${prenda.anticipo}
        </button>
        <p className={styles.nota}>El resto se acuerda con quien vende.</p>
      </section>
    </main>
  );
}
