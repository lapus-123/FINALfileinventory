// src/containers/components/Login.jsx
import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { lightMode, darkMode } from "../../utils/ColorTheme";

// API URL - make sure this matches your backend server
const API_URL = import.meta.env.VITE_REACT_APP;

export default function Login() {
    const navigate = useNavigate();

    const [username, setUsername] = useState("");
    const [password, setPassword] = useState("");
    const [showPassword, setShowPassword] = useState(false);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState("");
    const [isDarkMode, setIsDarkMode] = useState(false);

    useEffect(() => {
        // Check user's preferred theme
        const savedTheme = localStorage.getItem("theme") || "light";
        setIsDarkMode(savedTheme === "dark");

        // Apply theme
        if (savedTheme === "dark") {
            darkMode();
        } else {
            lightMode();
        }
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

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError("");

        if (!username || !password) {
            setError("Please enter both username and password.");
            return;
        }

        setLoading(true);

        try {
            const response = await fetch(`${API_URL}/api/auth/login`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    username: username.trim(),
                    password: password
                })
            });

            const data = await response.json();

            if (response.ok) {
                // Save token and user data
                localStorage.setItem('token', data.token);
                localStorage.setItem('user', JSON.stringify({
                    username: data.user.username,
                    id: data.user.id
                }));
                localStorage.setItem('lastLogin', new Date().toISOString());

                // Redirect to dashboard
                navigate("/dashboard", { replace: true });
            } else {
                // Handle different error types
                if (response.status === 401) {
                    setError("Invalid username or password.");
                } else if (response.status === 404) {
                    setError("Authentication service not available.");
                } else {
                    setError(data.message || "Login failed. Please try again.");
                }
            }
        } catch (error) {
            if (error.name === 'TypeError') {
                setError("Unable to connect to server. Please check if the backend is running on port 5000.");
            } else {
                setError("An unexpected error occurred. Please try again.");
            }
            console.error('Login error:', error);
        } finally {
            setLoading(false);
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
                {/* Logo */}
                <div className="flex justify-center mb-6">
                    <svg xmlns="http://www.w3.org/2000/svg" className="w-12 h-12"
                        viewBox="0 0 24 24" fill="none">
                        <path d="M4 4h7l2 2h7v14H4V4z" fill="url(#folderGradient)" />
                        <defs>
                            <linearGradient id="folderGradient" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="#3B82F6" />
                                <stop offset="100%" stopColor="#9333EA" />
                            </linearGradient>
                        </defs>
                    </svg>
                </div>

                <h2 className="text-2xl font-bold text-center mb-8">
                    File Manager Login
                </h2>

                {/* Error Message */}
                {error && (
                    <div className="mb-4 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md px-3 py-2">
                        {error}
                    </div>
                )}

                {/* Form */}
                <form onSubmit={handleSubmit} className="space-y-5">
                    <input
                        type="text"
                        placeholder="Username"
                        value={username}
                        onChange={(e) => setUsername(e.target.value)}
                        className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                        style={{
                            backgroundColor: "var(--card-bg)",
                            color: "var(--text-color)",
                            borderColor: "rgba(156,163,175,0.5)",
                        }}
                    />

                    <div className="relative">
                        <input
                            type={showPassword ? "text" : "password"}
                            placeholder="Password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="w-full px-4 py-3 rounded-lg border focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                            style={{
                                backgroundColor: "var(--card-bg)",
                                color: "var(--text-color)",
                                borderColor: "rgba(156,163,175,0.5)",
                            }}
                        />
                        <span
                            className="absolute right-3 top-3 text-gray-500 hover:text-gray-700 cursor-pointer"
                            onClick={() => setShowPassword((prev) => !prev)}
                        >
                            {showPassword ? (
                                <i className="fa-solid fa-eye-slash"></i>
                            ) : (
                                <i className="fa-solid fa-eye"></i>
                            )}
                        </span>
                    </div>

                    {showPassword && (
                        <p className="text-sm text-yellow-600 bg-yellow-50 border border-yellow-200 rounded-md px-3 py-2">
                            Warning: Your password is visible.
                        </p>
                    )}

                    <div className="flex flex-col space-y-3">
                        <button
                            type="submit"
                            disabled={loading}
                            className="w-full py-3 bg-blue-600 text-white rounded-lg shadow-md hover:bg-blue-700 transition flex items-center justify-center"
                        >
                            {loading && (
                                <svg
                                    className="animate-spin h-5 w-5 mr-2 text-white"
                                    xmlns="http://www.w3.org/2000/svg"
                                    fill="none"
                                    viewBox="0 0 24 24"
                                >
                                    <circle
                                        className="opacity-25"
                                        cx="12"
                                        cy="12"
                                        r="10"
                                        stroke="currentColor"
                                        strokeWidth="4"
                                    ></circle>
                                    <path
                                        className="opacity-75"
                                        fill="currentColor"
                                        d="M4 12a8 8 0 018-8v8z"
                                    ></path>
                                </svg>
                            )}
                            {loading ? "Signing In..." : "Sign In"}
                        </button>
                        <button
                            type="button"
                            onClick={() => navigate("/register")}
                            className="w-full py-3 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition"
                        >
                            Create an Account
                        </button>
                    </div>
                </form>
            </div>

            {/* Theme Toggle */}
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
                            <linearGradient id="moonGradient" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="white" />
                                <stop offset="50%" stopColor="#1E3A8A" />
                                <stop offset="100%" stopColor="black" />
                            </linearGradient>
                        </defs>
                        <path
                            fill="url(#moonGradient)"
                            d="M21 12.79A9 9 0 1111.21 3 7 7 0 0021 12.79z"
                        />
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
                            <linearGradient id="sunGradient" x1="0" y1="0" x2="1" y2="1">
                                <stop offset="0%" stopColor="yellow" />
                                <stop offset="100%" stopColor="orange" />
                            </linearGradient>
                        </defs>
                        <circle cx="12" cy="12" r="5" fill="url(#sunGradient)" />
                        <g stroke="url(#sunGradient)" strokeWidth="2">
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