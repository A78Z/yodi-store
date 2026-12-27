import { Minus, Plus } from "lucide-react";
import styles from "./QuantityPicker.module.css";

export default function QuantityPicker({ value, max, onChange, label = "", ...group }: {
  value: number; max: number; onChange: (value: number) => void; label?: string;
} & Pick<React.HTMLAttributes<HTMLDivElement>, "aria-label" | "aria-invalid" | "aria-describedby" | "tabIndex">) {
  return <div className={styles.picker} role="group" {...group}>
    <button type="button" aria-label={`Diminuer la quantité${label}`} disabled={value <= 1} onClick={() => onChange(value - 1)}><Minus size={18} aria-hidden="true" /></button>
    <output aria-live="polite" aria-label={`Quantité${label}`}>{value}</output>
    <button type="button" aria-label={`Augmenter la quantité${label}`} disabled={value >= max} onClick={() => onChange(value + 1)}><Plus size={18} aria-hidden="true" /></button>
  </div>;
}
