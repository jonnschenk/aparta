import Aparta from "../components/Aparta";

const prenda = {
  nombre: "Camiseta negra",
  talla: "M",
  precio: 400,
  anticipo: 100,
  foto: "/muestra.jpg",
};

export default function Inicio() {
  return <Aparta prenda={prenda} />;
}
