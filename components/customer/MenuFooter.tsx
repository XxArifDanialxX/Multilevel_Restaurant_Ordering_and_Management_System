import { BrandLogo } from "@/components/shared/BrandLogo";

/** Footer from the design. */
export function MenuFooter() {
  return (
    <footer className="mx-[18px] mt-7 border-t border-border pb-6 pt-6 text-center">
      <BrandLogo decorative className="mx-auto mb-3 h-14 w-14" />
      <b className="block text-[13px] text-[#524937]">
        Dayana Tomyam &amp; Western
      </b>
      <p className="mt-1.5 text-[11px] text-[#8c8374]">
        Terima kasih kerana menjamu selera bersama kami.
        <br />
        Harga dipaparkan dalam Ringgit Malaysia.
      </p>
    </footer>
  );
}
