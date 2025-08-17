// src/containers/components/Register.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { lightMode, darkMode } from "../../utils/ColorTheme";

// API URL - make sure this matches your backend server
const API_URL = import.meta.env.VITE_REACT_APP;

export default function Register() {
    const [regUsername, setRegUsername] = useState("");
    const [regPassword, setRegPassword] = useState("");
    const [confirmPassword, setConfirmPassword] = useState("");
    const [passwordVisible, setPasswordVisible] = useState(false);
    const [confirmPasswordVisible, setConfirmPasswordVisible] = useState(false);
    const [passwordStrength, setPasswordStrength] = useState("");
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [isDarkMode, setIsDarkMode] = useState(false);

    const navigate = useNavigate();

    // Apply theme mode
    useEffect(() => {
        const savedTheme = localStorage.getItem("theme") || "light";
        setIsDarkMode(savedTheme === "dark");
        savedTheme === "dark" ? darkMode() : lightMode();
    }, []);

    // Toggle theme
    const toggleTheme = () => {
        const newMode = !isDarkMode;
        setIsDarkMode(newMode);
        if (newMode) {
            darkMode();
        } else {
            lightMode();
        }
        localStorage.setItem("theme", newMode ? "dark" : "light");
    };

    // Password strength checker
    useEffect(() => {
        if (!regPassword) {
            setPasswordStrength("");
            return;
        }
        const strongRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[!@#$%^&*]).{8,}$/;
        const mediumRegex = /^(((?=.*[a-z])(?=.*[A-Z]))|((?=.*[a-z])(?=.*\d))|((?=.*[A-Z])(?=.*\d))).{6,}$/;

        if (strongRegex.test(regPassword)) {
            setPasswordStrength("Strong");
        } else if (mediumRegex.test(regPassword)) {
            setPasswordStrength("Medium");
        } else {
            setPasswordStrength("Weak");
        }
    }, [regPassword]);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!regUsername || !regPassword || !confirmPassword) {
            setError("Please fill in all fields.");
            return;
        }
        if (regPassword !== confirmPassword) {
            setError("Passwords do not match.");
            return;
        }
        if (passwordStrength === "Weak") {
            setError("Please use a stronger password.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/register`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: regUsername.trim(),
                    password: regPassword
                })
            });

            const data = await response.json();

            if (response.ok) {
                // ✅ Token-free mode: Just save user info
                localStorage.setItem('user', JSON.stringify({
                    username: data.user.username,
                    id: data.user.id
                }));
                localStorage.setItem('isLoggedIn', 'true');
                localStorage.setItem('lastLogin', new Date().toISOString());

                console.log("Registration successful");
                navigate("/login", { replace: true });
            } else {
                setError(data.message || "Registration failed");
            }
        } catch (error) {
            setError("Unable to connect to server. Please check if the backend is running on port 5000.");
            console.error('Registration error:', error);
        } finally {
            setLoading(false);
        }
    };

    const getStrengthColor = () => {
        switch (passwordStrength) {
            case "Strong":
                return "bg-green-500";
            case "Medium":
                return "bg-yellow-500";
            case "Weak":
                return "bg-red-500";
            default:
                return "bg-gray-300";
        }
    };

    return (
        <div
            className="flex items-center justify-center min-h-screen px-4"
            style={{
                background: `linear-gradient(to bottom right, var(--bg-gradient-from), var(--bg-gradient-via), var(--bg-gradient-to))`,
                color: "var(--text-color)",
            }}
        >
            <div
                className="relative shadow-xl rounded-2xl w-full max-w-md p-8 transform transition-all duration-500 hover:scale-[1.02]"
                style={{ backgroundColor: "var(--card-bg)" }}
            >
                {/* Logo (now bouncing) */}
                <div className="flex justify-center mb-6">
                    <div className="bg-blue-100 p-4 rounded-full shadow-lg animate-bounce">
                        <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="w-12 h-12 animate-pulse"
                            viewBox="0 0 24 24"
                            fill="none"
                            aria-hidden="true"
                        >
                            <defs>
                                <linearGradient id="folderGradientReg" x1="0" y1="0" x2="1" y2="1">
                                    <stop offset="0%" stopColor="#3B82F6" />
                                    <stop offset="100%" stopColor="#9333EA" />
                                </linearGradient>
                            </defs>
                            <path d="M4 4h7l2 2h7v14H4V4z" fill="url(#folderGradientReg)" />
                        </svg>
                    </div>
                </div>

                <h2 className="text-2xl font-bold text-center mb-8">Create Your Account</h2>

                {error && (
                    <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2 animate-pulse">
                        {error}
                    </div>
                )}

                <form onSubmit={handleSubmit} className="space-y-5">
                    {/* Username */}
                    <input
                        type="text"
                        placeholder="Username"
                        value={regUsername}
                        onChange={(e) => setRegUsername(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                        style={{
                            backgroundColor: "var(--card-bg)",
                            color: "var(--text-color)",
                            borderColor: "rgba(156,163,175,0.5)",
                        }}
                    />

                    {/* Password */}
                    <div className="relative">
                        <input
                            type={passwordVisible ? "text" : "password"}
                            placeholder="Password"
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 transition pr-12"
                            style={{
                                backgroundColor: "var(--card-bg)",
                                color: "var(--text-color)",
                                borderColor: "rgba(156,163,175,0.5)",
                            }}
                        />
                        <span
                            className="absolute inset-y-0 right-3 flex items-center cursor-pointer select-none"
                            onClick={() => setPasswordVisible(!passwordVisible)}
                            title={passwordVisible ? "Hide password" : "Show password"}
                        >
                            {passwordVisible ? (
                                <i className="fa-solid fa-eye-slash"></i>
                            ) : (
                                <i className="fa-solid fa-eye"></i>
                            )}
                        </span>
                    </div>

                    {/* Strength Meter */}
                    {passwordStrength && (
                        <div className="h-2 w-full rounded-full overflow-hidden bg-gray-200">
                            <div
                                className={`h-2 ${getStrengthColor()} transition-all duration-500`}
                                style={{
                                    width:
                                        passwordStrength === "Strong" ? "100%" : passwordStrength === "Medium" ? "66%" : "33%",
                                }}
                            ></div>
                        </div>
                    )}

                    {/* Confirm Password */}
                    <div className="relative">
                        <input
                            type={confirmPasswordVisible ? "text" : "password"}
                            placeholder="Confirm Password"
                            value={confirmPassword}
                            onChange={(e) => setConfirmPassword(e.target.value)}
                            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 transition pr-12"
                            style={{
                                backgroundColor: "var(--card-bg)",
                                color: "var(--text-color)",
                                borderColor: "rgba(156,163,175,0.5)",
                            }}
                        />
                        <span
                            className="absolute inset-y-0 right-3 flex items-center cursor-pointer select-none"
                            onClick={() => setConfirmPasswordVisible(!confirmPasswordVisible)}
                            title={confirmPasswordVisible ? "Hide password" : "Show password"}
                        >
                            {confirmPasswordVisible ? (
                                <i className="fa-solid fa-eye-slash"></i>
                            ) : (
                                <i className="fa-solid fa-eye"></i>
                            )}
                        </span>
                    </div>

                    {/* Actions */}
                    <div className="flex flex-col space-y-3">
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-green-600 text-white rounded-lg shadow-md hover:bg-green-700 transition flex items-center justify-center"
                        >
                            {loading && (
                                <svg
                                    className="animate-spin h-5 w-5 mr-2 text-white"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v8z"></path>
                                </svg>
                            )}
                            {loading ? "Registering..." : "Register"}
                        </button>

                        <button
                            type="button"
                            onClick={() => navigate("/login")}
                            className="w-full py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                        >
                            Already have an account? Sign In
                        </button>
                    </div>
                </form>
            </div>

            {/* Theme Toggle bottom-right */}
            <div className="fixed bottom-4 right-4 cursor-pointer">
                {isDarkMode ? (
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-10 h-10"
                        viewBox="0 0 24 24"
                        fill="none"
                        onClick={toggleTheme}
                    >
                        <defs>
                            <linearGradient id="moonGradientReg" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="white" />
                                <stop offset="50%" stopColor="#1E3A8A" />
                                <stop offset="100%" stopColor="black" />
                            </linearGradient>
                        </defs>
                        <path fill="url(#moonGradientReg)" d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z" />
                    </svg>
                ) : (
                    <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="w-10 h-10"
                        viewBox="0 0 24 24"
                        fill="none"
                        onClick={toggleTheme}
                    >
                        <defs>
                            <linearGradient id="sunGradientReg" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#facc15" />
                                <stop offset="100%" stopColor="#fb923c" />
                            </linearGradient>
                        </defs>
                        <circle cx="12" cy="12" r="5" fill="url(#sunGradientReg)" />
                        <g stroke="url(#sunGradientReg)" strokeWidth="2">
                            <line x1="12" y1="1" x2="12" y2="4" />
                            <line x1="12" y1="20" x2="12" y2="23" />
                            <line x1="4.22" y1="4.22" x2="6.34" y2="6.34" />
                            <line x1="17.66" y1="17.66" x2="19.78" y2="19.78" />
                            <line x1="1" y1="12" x2="4" y2="12" />
                            <line x1="20" y1="12" x2="23" y2="12" />
                            <line x1="4.22" y1="19.78" x2="6.34" y2="17.66" />
                            <line x1="17.66" y1="6.34" x2="19.78" y2="4.22" />
                        </g>
                    </svg>
                )}
            </div>
        </div>
    );
}

Register.propTypes = {
    onLoginClick: PropTypes.func,
};