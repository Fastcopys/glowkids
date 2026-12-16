import Image from "next/image";

export function BrandMark() {
  return (
    <Image
      className="brand-mark"
      src="/glowkids-logo.jpg"
      alt=""
      width={42}
      height={42}
    />
  );
}
