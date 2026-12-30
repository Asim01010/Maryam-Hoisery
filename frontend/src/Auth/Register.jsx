import { signIn } from "../shop";
import { useNavigate, useLocation } from "react-router-dom";
// Register.jsx
import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import { Mail, Lock, User } from "lucide-react";
import { AuthLayout, InputField, SubmitButton } from "./AuthLayout";

const strengthOf = (pw) => {
  let s = 0;
  if (pw.length >= 8) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw)) s++;
  if (/[^A-Za-z0-9]/.test(pw)) s++;
  return s;
};
const STRENGTH = [
  { label: "Too short", bar: "bg-red-500" },
  { label: "Weak", bar: "bg-red-500" },
  { label: "Fair", bar: "bg-orange-500" },
  { label: "Good", bar: "bg-[#48CAB2]" },
  { label: "Strong", bar: "bg-[#48CAB2]" },
];

const Register = () => {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [agree, setAgree] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();

  const strength = useMemo(() => strengthOf(form.password), [form.password]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.firstName.trim()) er.firstName = "Enter your first name.";
    if (!form.lastName.trim()) er.lastName = "Enter your last name.";
    if (!form.email.trim()) er.email = "Enter your email address.";
    else if (!/^\S+@\S+\.\S+$/.test(form.email))
      er.email = "Enter a valid email address, like name@example.com.";
    if (form.password.length < 8) er.password = "Use at least 8 characters.";
    if (form.confirm !== form.password) er.confirm = "Passwords don't match.";
    if (!agree) er.agree = "Please confirm your details.";
    return er;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      const user = await signIn("register", {
        name: form.firstName.trim() + " " + form.lastName.trim(),
        email: form.email,
        password: form.password,
      });
      navigate(state?.next || (user.role === "admin" ? "/admin" : "/account"), {
        replace: true,
      });
    } catch (e) {
      setErrors({ form: e.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout
      image="https://images.unsplash.com/photo-1558769132-cb1a40ed0ada?ixlib=rb-4.0.3&auto=format&fit=crop&w=1400&q=80"
      heading="Make it yours"
      text="Track your orders and get updates from Maryam Hosiery."
    >
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
        Create account
      </h1>
      <p className="text-gray-600 mb-8">
        Already have one?{" "}
        <Link
          to="/login"
          state={state}
          className="font-medium text-[#48CAB2] hover:text-[#3da890]"
        >
          Sign in
        </Link>
      </p>

      <form onSubmit={handleSubmit} noValidate className="space-y-5">
        {errors.form && (
          <div
            role="alert"
            className="px-4 py-3 bg-red-50 border border-red-200 text-sm text-red-600"
          >
            {errors.form}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <InputField
            id="firstName"
            label="First name"
            icon={User}
            autoComplete="given-name"
            value={form.firstName}
            onChange={handleChange}
            error={errors.firstName}
          />
          <InputField
            id="lastName"
            label="Last name"
            icon={User}
            autoComplete="family-name"
            value={form.lastName}
            onChange={handleChange}
            error={errors.lastName}
          />
        </div>

        <InputField
          id="email"
          label="Email"
          type="email"
          icon={Mail}
          autoComplete="email"
          placeholder="name@example.com"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
        />

        <div>
          <InputField
            id="password"
            label="Password"
            type="password"
            icon={Lock}
            autoComplete="new-password"
            placeholder="At least 8 characters"
            value={form.password}
            onChange={handleChange}
            error={errors.password}
          />
          {form.password && (
            <div className="mt-2" aria-live="polite">
              <div className="flex gap-1.5">
                {[1, 2, 3, 4].map((i) => (
                  <span
                    key={i}
                    className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                      i <= strength ? STRENGTH[strength].bar : "bg-gray-200"
                    }`}
                  />
                ))}
              </div>
              <p className="mt-1 text-xs text-gray-500">
                Password strength: {STRENGTH[strength].label}
              </p>
            </div>
          )}
        </div>

        <InputField
          id="confirm"
          label="Confirm password"
          type="password"
          icon={Lock}
          autoComplete="new-password"
          placeholder="Re-enter your password"
          value={form.confirm}
          onChange={handleChange}
          error={errors.confirm}
        />

        <div>
          <label className="flex items-start gap-2 text-sm text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={agree}
              onChange={(e) => {
                setAgree(e.target.checked);
                if (errors.agree)
                  setErrors((er) => ({ ...er, agree: undefined }));
              }}
              className="w-4 h-4 mt-0.5 accent-[#48CAB2]"
            />
            <span>I confirm my account details are correct.</span>
          </label>
          {errors.agree && (
            <p className="mt-1.5 text-sm text-red-500">{errors.agree}</p>
          )}
        </div>

        <SubmitButton loading={loading}>
          {loading ? "Creating account…" : "Create account"}
        </SubmitButton>
      </form>
    </AuthLayout>
  );
};

export default Register;
