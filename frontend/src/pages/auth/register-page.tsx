import { useState, type FormEvent } from "react"
import { Link, useNavigate, useSearchParams } from "react-router"
import { toast } from "sonner"
import { Button } from "@/components/ui/button"
import { Field, FieldDescription, FieldError, FieldGroup, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { useAuth } from "@/hooks/use-auth"
import { errorMessage, fieldErrors } from "@/lib/api"
import { AuthCard } from "./auth-card"

export default function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()
  const [params] = useSearchParams()
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "", password_confirmation: "" })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [submitting, setSubmitting] = useState(false)

  const set = (key: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement>) => setForm({ ...form, [key]: e.target.value })

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrors({})
    setSubmitting(true)
    try {
      await register(form)
      toast.success("Akun berhasil dibuat. Selamat datang!")
      const redirect = params.get("redirect")
      navigate(redirect && redirect.startsWith("/") ? redirect : "/", { replace: true })
    } catch (err) {
      const fe = fieldErrors(err)
      setErrors(Object.keys(fe).length ? fe : { form: errorMessage(err) })
    } finally {
      setSubmitting(false)
    }
  }

  const field = (key: keyof typeof form, label: string, props: React.ComponentProps<"input"> = {}, description?: string) => (
    <Field data-invalid={!!errors[key]}>
      <FieldLabel htmlFor={key}>{label}</FieldLabel>
      <Input id={key} value={form[key]} onChange={set(key)} aria-invalid={!!errors[key]} {...props} />
      {description && !errors[key] && <FieldDescription>{description}</FieldDescription>}
      {errors[key] && <FieldError>{errors[key]}</FieldError>}
    </Field>
  )

  return (
    <AuthCard
      title="Buat akun baru"
      description="Daftar untuk memesan tiket dan menyimpan riwayat tontonan"
      footer={
        <>
          Sudah punya akun?{" "}
          <Link to="/login" className="font-medium text-foreground underline-offset-4 hover:underline">
            Masuk
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit}>
        <FieldGroup>
          {field("name", "Nama lengkap", { autoComplete: "name", required: true })}
          {field("email", "Email", { type: "email", autoComplete: "email", required: true, placeholder: "nama@email.com" })}
          {field("phone", "Nomor HP (opsional)", { type: "tel", autoComplete: "tel", placeholder: "08xxxxxxxxxx" })}
          {field("password", "Password", { type: "password", autoComplete: "new-password", required: true }, "Minimal 8 karakter.")}
          {field("password_confirmation", "Konfirmasi password", { type: "password", autoComplete: "new-password", required: true })}
          {errors.form && <FieldError>{errors.form}</FieldError>}
          <Button type="submit" className="w-full" disabled={submitting}>
            {submitting && <Spinner />} Daftar
          </Button>
        </FieldGroup>
      </form>
    </AuthCard>
  )
}
