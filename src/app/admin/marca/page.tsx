import { getStore } from "@/lib/demo-data";
import { str, type AnyRec } from "@/components/panels/helpers";
import { PageTitle, Section } from "@/components/panels/ui";
import { BrandForm } from "@/components/panels/forms";

export default function AdminMarcaPage() {
  const s: AnyRec = getStore() as AnyRec;
  const brand: AnyRec = s.brand ?? {};
  return (
    <>
      <PageTitle title="Marca da plataforma"
        subtitle="Nome, logo e cores exibidos no painel e nos sites (white-label)." />
      <Section title="PlatformBrand">
        <BrandForm initial={{
          name: str(brand, "name") || "ToHub Sites",
          companyName: str(brand, "companyName") || "ToHub",
          logoLight: str(brand, "logoLight"),
          logoDark: str(brand, "logoDark"),
          symbol: str(brand, "symbol"),
          primaryColor: str(brand, "primaryColor") || "#2563eb",
          accentColor: str(brand, "accentColor") || "#06b6d4",
          rootDomain: str(brand, "rootDomain") || "tohub.com.br",
          supportEmail: str(brand, "supportEmail"),
        }} />
      </Section>
    </>
  );
}
