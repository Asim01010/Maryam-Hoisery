import { signIn } from "../shop";
import { useNavigate, useLocation } from "react-router-dom";
// Login.jsx
import { useState } from "react";
import { Link } from "react-router-dom";
import { Mail, Lock } from "lucide-react";
import { AuthLayout, InputField, SubmitButton } from "./AuthLayout";

const Login = () => {
  const [form, setForm] = useState({ email: "", password: "" });
  const [remember, setRemember] = useState(false);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const { state } = useLocation();

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
    if (errors[name]) setErrors((er) => ({ ...er, [name]: undefined }));
  };

  const validate = () => {
    const er = {};
    if (!form.email.trim()) er.email = "Enter your email address.";
    else if (!/^\S+@\S+\.\S+$/.test(form.email))
      er.email = "Enter a valid email address, like name@example.com.";
    if (!form.password) er.password = "Enter your password.";
    return er;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const er = validate();
    setErrors(er);
    if (Object.keys(er).length) return;

    setLoading(true);
    try {
      const user = await signIn("login", form, remember);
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
      image="https://images.unsplash.com/photo-1445205170230-053b83016050?ixlib=rb-4.0.3&auto=format&fit=crop&w=1400&q=80"
      heading="Welcome back"
      text="Track your orders and get updates from Maryam Hosiery."
    >
      <h1 className="text-3xl md:text-4xl font-bold text-gray-900 mb-2">
        Sign in
      </h1>
      <p className="text-gray-600 mb-8">
        New here?{" "}
        <Link
          to="/register"
          state={state}
          className="font-medium text-[#48CAB2] hover:text-[#3da890]"
        >
          Create an account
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

        <InputField
          id="password"
          label="Password"
          type="password"
          icon={Lock}
          autoComplete="current-password"
          placeholder="Enter your password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
        />

        <div className="flex items-center justify-between text-sm">
          <label className="flex items-center gap-2 text-gray-700 cursor-pointer">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="w-4 h-4 accent-[#48CAB2]"
            />
            Remember me
          </label>
        </div>

        <SubmitButton loading={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </SubmitButton>
      </form>
    </AuthLayout>
  );
};

export default Login;
