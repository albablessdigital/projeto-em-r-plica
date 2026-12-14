import { brand } from "@/config/brand";
import { logoImage } from "@/config/logo-image";

// Símbolo aprovado por Júnior em 2026-12-14: a imagem escolhida, sem
// redesenho. Ver src/config/logo-image.ts.
export function LogoMark({ className = "size-10" }: { className?: string }) {
  return (
    <img
      src={logoImage}
      alt={brand.name}
      className={`${className} rounded-[22%] object-cover`}
      draggable={false}
    />
  );
}
