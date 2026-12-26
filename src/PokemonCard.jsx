import { Link } from "react-router";
import typeColors from "./typeColors";

export default function PokemonCard({
    pokemon,
    team,
    addPokemon,
    removePokemon,
    maxTeamSize,
    view
}) {
    const secondaryButtonClass =
        "rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm font-semibold text-slate-900 hover:bg-stone-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 disabled:cursor-not-allowed disabled:opacity-40";
    const primaryButtonClass =
        "rounded-lg border border-red-600 bg-red-600 px-3 py-2 text-sm font-semibold text-white hover:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700";



    const bst = pokemon.stats.reduce(
        (total, stat) => total + stat.base_stat,
        0
    )

    const artwork = pokemon.sprites.other["official-artwork"].front_default
    const isInTeam = team.some(item => item.id === pokemon.id)
    const teamIsFull = team.length >= maxTeamSize

    return (
        <article className={`rounded-xl border border-gray-200 bg-white p-4 shadow-sm dark:border-slate-700 dark:bg-[#101e36] ${
            view === "list" ? "flex flex-col items-center gap-4 sm:flex-row" : ""
        }`}>
            <div className="w-full">
                <p className="text-sm font-semibold text-gray-500 dark:text-slate-400">
                    #{String(pokemon.id).padStart(3, "0")}
                </p>

                <img
                    src={artwork}
                    alt={pokemon.name}
                    loading="lazy"
                    className="mx-auto h-40 w-40 object-contain"
                />
            </div>

            <div className="w-full">
                <h2 className="text-center text-xl font-bold capitalize">
                    {pokemon.name}
                </h2>

                <div className="mt-3 flex justify-center gap-2">
                    {pokemon.types.map(type => (
                        <span
                            key={type.type.name}
                            className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white ${typeColors[type.type.name] || "bg-gray-500"}`}
                        >
                            {type.type.name}
                        </span>
                    ))}
                </div>

                <p className="mt-4 text-center font-semibold">
                    BST: {bst}
                </p>

                <div className="mt-4 flex justify-center">
                    <button
                        onClick={() => isInTeam
                            ? removePokemon(pokemon.id)
                            : addPokemon(pokemon)
                        }
                        disabled={!isInTeam && teamIsFull}
                        title={!isInTeam && teamIsFull
                            ? `Your team is full. Remove a Pokémon before adding another.`
                            : ""
                        }
                        className={isInTeam
                            ? secondaryButtonClass
                            : primaryButtonClass
                        }
                    >
                        {isInTeam ? "Remove from Team" : "Add to Team"} 
                    </button>
                </div>

                <div className="mt-4 flex justify-center">
                    <Link
                        to={`/pokemon/${pokemon.id}`}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-red-700 underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-700 dark:text-red-400"
                    >
                        Open {pokemon.name} page <span aria-hidden="true">→</span>
                    </Link>
                </div>


                {!isInTeam && teamIsFull && (
                    <p className="mt-2 text-center text-xs text-red-600 dark:text-red-400">
                        Team is full ({maxTeamSize}/{maxTeamSize}). Remove a Pokémon first.
                    </p>
                )}
            </div>
        </article>
    )
}