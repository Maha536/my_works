import Image from "next/image";

export function VillageLogo({ size = 40 }: { size?: number }) {
  return (
    <Image
      src="/village-logo.jpg"
      alt="పెద్దిరెడ్డిపల్లి — village temple"
      width={size}
      height={size}
      className="shrink-0 rounded-full object-cover shadow-sm ring-2 ring-white/70"
      priority
    />
  );
}