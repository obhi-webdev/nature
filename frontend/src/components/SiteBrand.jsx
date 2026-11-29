import { Leaf } from "lucide-react";
import { useSettings } from "../context/SettingsContext";

export default function SiteBrand() {
  const settings = useSettings();

  if (settings.logo) {
    return (
      <img
        src={settings.logo}
        alt={settings.brandName}
        className="max-w-[180px] max-h-12 object-contain"
      />
    );
  }

  return (
    <>
      <Leaf size={27}/>
      <span>{settings.brandName}</span>
    </>
  );
}
