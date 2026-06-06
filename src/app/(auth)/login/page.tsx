"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "../../../contexts/AuthContext";
import Image from "next/image";
import logo from "../../../assets/logos/main.png";
import LoadingOverlay from "@/components/LoadingOverlay";

export default function LoginPage() {
  const [email, setEmail] = useState("");
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [showPin, setShowPin] = useState(false);
  const [isResetLoading, setIsResetLoading] = useState(false);
  const [resetMessage, setResetMessage] = useState("");
  const [resetError, setResetError] = useState("");
  const [showResetForm, setShowResetForm] = useState(false);
  const [resetEmail, setResetEmail] = useState("");
  const { login, isAuthenticated, mustChangePin, roles, requestPinReset } =
    useAuth();
  const router = useRouter();

  const getRedirectPath = () => {
    if (!roles || roles.length === 0) {
      return "/users-dashboard";
    }

    if (roles.includes("CLIENT_ADMIN")) {
      return "/dashboard";
    }

    if (roles.includes("MANAGER")) {
      return "/managers-dashboard";
    }

    return "/users-dashboard";
  };

  useEffect(() => {
    if (isAuthenticated) {
      if (mustChangePin) {
        router.push("/set-new-pin");
      } else {
        const redirectPath = getRedirectPath();
        router.push(redirectPath);
      }
    }
  }, [isAuthenticated, mustChangePin, roles, router]);

  const handleResetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resetEmail) {
      setResetError("Please enter your email address");
      return;
    }

    setIsResetLoading(true);
    setResetError("");
    setResetMessage("");

    try {
      const result = await requestPinReset(resetEmail);
      console.log("Reset result:", result);
      if (result.success) {
        setResetMessage(
          result.message ||
            "PIN reset instructions have been sent to your email",
        );
        setResetError("");
        setTimeout(() => {
          setShowResetForm(false);
          setResetMessage("");
        }, 3000);
      } else {
        setResetError(
          result.message ||
            "User not found or Not activated. Please try again.",
        );
      }
    } catch (err) {
      setResetError("Network error. Please try again.");
    } finally {
      setIsResetLoading(false);
    }
  };

  const handleBackToLogin = () => {
    setShowResetForm(false);
    setResetEmail("");
    setResetError("");
    setResetMessage("");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setResetError("");
    setResetMessage("");
    setIsLoading(true);

    if (!email || !pin) {
      setError("Please enter both email and PIN");
      setIsLoading(false);
      return;
    }

    try {
      const result = await login(email, pin);
      if (result.success) {
        if (result.mustChangePin) {
          router.push("/set-new-pin");
        }
      } else {
        setError("Invalid email or PIN");
      }
    } catch (err) {
      setError("Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen dark:bg-gray-900">
      {/* Left side - Branding */}
      <div className="hidden items-center justify-center bg-gradient-to-br from-gray to-gray dark:from-gray-800 dark:to-gray-700 lg:flex lg:w-1/2">
        <div className="flex flex-col items-center text-white">
          <div
            className="relative flex h-16 w-36 items-center justify-center"
            style={{ width: "10rem" }}
          >
            <Image
              alt="paramotoruser logo"
              src={logo}
              fill
              className="object-contain drop-shadow-xl"
              sizes="100vw"
              priority
            />
          </div>
          <div className="mb-2 mt-4 w-32 border-t border-white/20"></div>
          <div className="mt-2 flex animate-fade-in items-center space-x-2">
            <span className="text-sm font-medium tracking-wide text-gray-400">
              Powered by
            </span>
            <span className="relative px-2 text-lg font-bold tracking-wide text-[#343265]">
              <span className="rounded bg-[#f8f8ff] px-1">Paramotor</span>
              <span className="absolute -bottom-1 left-0 block h-1 w-full rounded-full bg-[#e02927]" />
            </span>
          </div>
        </div>
      </div>

      {/* Right side - Login Form */}
      <div className="flex w-full items-center justify-center p-8 dark:bg-gray-900 lg:w-1/2">
        <div className="w-full max-w-md space-y-8">
          <div className="text-center">
            <h2 className="mb-2 text-3xl font-bold text-gray-900 dark:text-white">
              {showResetForm ? "Reset PIN" : "Sign In"}
            </h2>
            <p className="text-gray-600 dark:text-gray-300">
              {showResetForm
                ? "Enter your email to receive reset instructions"
                : "Enter your credentials to access your account"}
            </p>
          </div>

          {showResetForm ? (
            <form className="mt-8 space-y-6" onSubmit={handleResetPin}>
              <div>
                <label
                  htmlFor="resetEmail"
                  className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                >
                  Email Address
                </label>
                <input
                  id="resetEmail"
                  name="resetEmail"
                  type="email"
                  autoComplete="email"
                  required
                  className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:ring-blue-400"
                  placeholder="Enter your email"
                  value={resetEmail}
                  onChange={(e) => setResetEmail(e.target.value)}
                />
              </div>

              {resetError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                  {resetError}
                </div>
              )}

              {resetMessage && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-600 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400">
                  {resetMessage}
                </div>
              )}

              <div className="space-y-3">
                <button
                  type="submit"
                  disabled={isResetLoading}
                  className="flex w-full justify-center rounded-lg border border-transparent bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition duration-200 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-700 dark:hover:bg-blue-600 dark:focus:ring-blue-400"
                >
                  {isResetLoading ? "Sending..." : "Send Reset Instructions"}
                </button>

                <button
                  type="button"
                  onClick={handleBackToLogin}
                  className="flex w-full justify-center rounded-lg border border-gray-300 bg-white px-4 py-3 text-sm font-medium text-gray-700 shadow-sm transition duration-200 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 dark:border-gray-600 dark:bg-gray-700 dark:text-gray-300 dark:hover:bg-gray-600 dark:focus:ring-blue-400"
                >
                  Back to Sign In
                </button>
              </div>
            </form>
          ) : (
            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
              <div className="space-y-4">
                <div>
                  <label
                    htmlFor="email"
                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    Email Address
                  </label>
                  <input
                    id="email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    required
                    className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:ring-blue-400"
                    placeholder="Enter your email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="pin"
                    className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300"
                  >
                    PIN
                  </label>
                  <div className="relative">
                    <input
                      id="pin"
                      name="pin"
                      type={showPin ? "text" : "password"}
                      autoComplete="current-password"
                      required
                      className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 pr-10 text-gray-900 focus:border-transparent focus:outline-none focus:ring-2 focus:ring-blue-500 dark:border-gray-600 dark:bg-gray-700 dark:text-white dark:focus:ring-blue-400"
                      placeholder="Enter your PIN"
                      value={pin}
                      onChange={(e) => setPin(e.target.value)}
                    />
                    <button
                      type="button"
                      className="absolute inset-y-0 right-0 flex items-center pr-3"
                      onClick={() => setShowPin(!showPin)}
                    >
                      {showPin ? (
                        <svg
                          className="h-5 w-5 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.878 9.878L3 3m6.878 6.878L21 21"
                          />
                        </svg>
                      ) : (
                        <svg
                          className="h-5 w-5 text-gray-400 hover:text-gray-600 dark:text-gray-400 dark:hover:text-gray-300"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                          />
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                  <div className="mt-2 text-right">
                    <button
                      type="button"
                      onClick={() => setShowResetForm(true)}
                      className="text-sm text-blue-600 hover:text-blue-500 dark:text-blue-400 dark:hover:text-blue-300"
                    >
                      Forgot PIN?
                    </button>
                  </div>
                </div>
              </div>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                  {error}
                </div>
              )}

              {resetError && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600 dark:border-red-800 dark:bg-red-900/20 dark:text-red-400">
                  {resetError}
                </div>
              )}

              {resetMessage && (
                <div className="rounded-lg border border-green-200 bg-green-50 px-4 py-3 text-sm text-green-600 dark:border-green-800 dark:bg-green-900/20 dark:text-green-400">
                  {resetMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isLoading}
                className="flex w-full justify-center rounded-lg border border-transparent bg-blue-600 px-4 py-3 text-sm font-medium text-white shadow-sm transition duration-200 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-blue-700 dark:hover:bg-blue-600 dark:focus:ring-blue-400"
              >
                {isLoading ? (
                  <LoadingOverlay message=" Signing in..." />
                ) : (
                  "Sign In"
                )}
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
