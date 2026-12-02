import { btnCls, inputCls } from "@/components/admin/ui";

export function Text({ id, label, defaultValue, required = true, type = "text", ...rest }: { id: string; label: string; defaultValue?: string | number | null; required?: boolean; type?: string } & Record<string, unknown>) {
  return (<div><label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
    <input id={id} name={id} type={type} defaultValue={defaultValue ?? ""} required={required} className={inputCls} {...rest} /></div>);
}
export function Area({ id, name, label, defaultValue, rows = 6, required = true }: { id: string; name?: string; label: string; defaultValue?: string; rows?: number; required?: boolean }) {
  return (<div><label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
    <textarea id={id} name={name ?? id} rows={rows} defaultValue={defaultValue ?? ""} required={required} className={inputCls} /></div>);
}
export function Check({ id, label, defaultChecked }: { id: string; label: string; defaultChecked?: boolean }) {
  return (<label className="flex items-center gap-2 text-sm"><input type="checkbox" name={id} defaultChecked={defaultChecked} />{label}</label>);
}
export function ImageField({ id = "image", label }: { id?: string; label: string }) {
  return (<div><label htmlFor={id} className="mb-1 block text-sm font-semibold">{label}</label>
    <input id={id} name="image" type="file" accept="image/jpeg,image/png,image/webp" className="block w-full text-sm" />
    <p className="mt-1 text-xs text-white/60">JPG, PNG ou WebP, até 3 MB.</p></div>);
}
export const Submit = ({ children }: { children: React.ReactNode }) => <button className={btnCls}>{children}</button>;
export const DeleteBtn = ({ action, id, what }: { action: (f: FormData) => Promise<void>; id: string; what: string }) => (
  <form action={action}><input type="hidden" name="id" value={id} />
    <button aria-label={`Excluir ${what}`} className="rounded-lg border-2 border-red-300 px-3 py-1 text-sm font-semibold text-red-200 hover:bg-red-300/10">Excluir</button></form>
);
