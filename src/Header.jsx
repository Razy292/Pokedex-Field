import { Link } from "react-router"
import { useEffect, useState } from "react";

const navLinkClass = `
    rounded-full px-3 py-2 text-sm font-semibold 
    text-stone-700 hover:bg-stone-100 hover:text-slate-900 
    dark:text-slate-200 dark:hover:bg-slate-700 dark:hover:text-white
    focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700`;

export default function Header({ teamCount }) {
    const [theme, setTheme] = useState(() => {
        const savedTheme = localStorage.getItem("theme");

        if (savedTheme) {
            return savedTheme
        }

        return window.matchMedia("(prefers-color-scheme: dark)").matches
            ? "dark"
            : "light"
    });

    useEffect(() => {
        document.documentElement.classList.toggle("dark", theme === "dark")
        localStorage.setItem("theme", theme)
    }, [theme])

    function toggleTheme() {
        setTheme(theme === "light"
            ? "dark"
            : "light"
        )
    }

    return (
        <header className="border-b border-gray-200 bg-white dark:border-slate-700 dark:bg-[#101e36]">
            <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">

                <div className="flex items-center gap-3">
                    <span aria-hidden="true" className="relative inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-slate-900 bg-white dark:border-slate-200 dark:bg-[#101e36]">
                        <span className="absolute inset-x-0 top-1/2 h-0.5 -translate-y-1/2 bg-slate-900 dark:bg-slate-200" />
                        <span className="relative h-3 w-3 rounded-full border-2 border-slate-900 bg-red-600 dark:border-slate-200" />
                    </span>

                    <span className="text-lg font-black tracking-tight text-slate-900 dark:text-white">
                        Kanto Pokédex
                    </span>
                </div>

                <nav>
                    <Link to="/" className={navLinkClass}>Field Guide</Link>
                    <Link to="/team" className={navLinkClass}>Team Builder ({teamCount})</Link>
                    <Link to="/compare" className={navLinkClass}>Compare</Link>
                    <Link to="/quiz" className={navLinkClass}>Quiz</Link>
                </nav>

                <button
                    onClick={toggleTheme}
                    className="ml-auto rounded-lg border border-gray-400 px-3 py-2 text-sm text-gray-800 hover:bg-gray-200 dark:border-slate-500 dark:text-slate-100 dark:hover:bg-slate-700"
                    aria-label={`Switch to ${theme === "light" ? "dark" : "light"} mode`}
                >
                    {theme === "light" ? "Dark mode" : "Light mode"}
                </button>

            </div>
        </header>
    )
}