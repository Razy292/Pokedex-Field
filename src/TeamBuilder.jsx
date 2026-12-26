import { useEffect, useState } from "react";
import { Link } from "react-router";
import typeColors from "./typeColors";

const pokemonTypes = [
  "normal", "fire", "water", "electric", "grass", "ice",
  "fighting", "poison", "ground", "flying", "psychic", "bug",
  "rock", "ghost", "dragon", "dark", "steel", "fairy"
];

function getMultiplier(attackingType, defendingTypes, typeChart) {
  const relations = typeChart[attackingType];

  if (!relations) return 1;

  let multiplier = 1;

  defendingTypes.forEach(defendingType => {
    if (relations.no_damage_to.includes(defendingType)) {
      multiplier *= 0;
    } else if (relations.double_damage_to.includes(defendingType)) {
      multiplier *= 2;
    } else if (relations.half_damage_to.includes(defendingType)) {
      multiplier *= 0.5;
    }
  });

  return multiplier;
}

export default function TeamBuilder({
  team,
  removePokemon,
  clearTeam
}) {
  const [typeChart, setTypeChart] = useState({});
  const [loadingTypes, setLoadingTypes] = useState(true);
  const [typeError, setTypeError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function fetchTypeChart() {
      try {
        const results = await Promise.all(
          pokemonTypes.map(async type => {
            const response = await fetch(
              `https://pokeapi.co/api/v2/type/${type}`,
              { signal: controller.signal }
            );

            if (!response.ok) {
              throw new Error("Failed to load type information");
            }

            const data = await response.json();

            return [
              type,
              data.damage_relations
            ];
          })
        );

        setTypeChart(Object.fromEntries(results));
      } catch (error) {
        if (error.name !== "AbortError") {
          setTypeError("Unable to load type effectiveness.");
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoadingTypes(false);
        }
      }
    }

    fetchTypeChart();

    return () => controller.abort();
  }, []);

  const averageBST = team.length
    ? team.reduce((total, pokemon) => {
        const bst = pokemon.stats.reduce(
          (sum, stat) => sum + stat.base_stat,
          0
        );

        return total + bst;
      }, 0) / team.length
    : 0;

  const averageStats = team.length
    ? team.reduce((averages, pokemon) => {
        pokemon.stats.forEach(stat => {
          averages[stat.stat.name] =
            (averages[stat.stat.name] || 0) + stat.base_stat;
        });

        return averages;
      }, {})
    : {};

  Object.keys(averageStats).forEach(stat => {
    averageStats[stat] = averageStats[stat] / team.length;
  });

  const teamAttackTypes = [
    ...new Set(team.flatMap(pokemon =>
      pokemon.types.map(type => type.type.name)
    ))
  ];

  const coveredTypes = loadingTypes
    ? []
    : pokemonTypes.filter(defendingType =>
        teamAttackTypes.some(attackingType =>
          getMultiplier(attackingType, [defendingType], typeChart) > 1
        )
      );

  const uncoveredTypes = pokemonTypes.filter(
    type => !coveredTypes.includes(type)
  );

  const sharedWeaknesses = loadingTypes
    ? []
    : pokemonTypes.filter(attackingType => {
        const affectedMembers = team.filter(pokemon => {
          const defendingTypes = pokemon.types.map(
            type => type.type.name
          );

          return getMultiplier(
            attackingType,
            defendingTypes,
            typeChart
          ) > 1;
        });

        return affectedMembers.length >= 2;
      });

  function handleClearTeam() {
    const confirmed = window.confirm(
      "Are you sure you want to clear your entire team?"
    );

    if (confirmed) {
      clearTeam();
    }
  }

  return (
    <section className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Team Builder</h1>
        <p className="mt-2 text-gray-600 dark:text-slate-300">
          Build and analyse your Pokémon team.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {Array.from({ length: 6 }).map((_, index) => {
          const pokemon = team[index];

          return (
            <article
              key={index}
              className="flex min-h-48 flex-col items-center justify-center rounded-xl border border-stone-300 bg-white p-3 dark:border-slate-700 dark:bg-[#101e36]"
            >
              {pokemon ? (
                <>
                  <p className="text-sm text-gray-500 dark:text-slate-400">
                    Slot {index + 1}
                  </p>

                  <img
                    src={pokemon.sprites.other["official-artwork"].front_default}
                    alt={pokemon.name}
                    className="h-24 w-24 object-contain"
                  />

                  <Link
                    to={`/pokemon/${pokemon.id}`}
                    className="font-bold capitalize text-red-700 hover:underline dark:text-red-400"
                  >
                    {pokemon.name}
                  </Link>

                  <div className="mt-2 flex flex-wrap justify-center gap-1">
                    {pokemon.types.map(type => (
                      <span
                        key={type.type.name}
                        className={`rounded-full px-2 py-1 text-xs font-semibold capitalize text-white ${
                          typeColors[type.type.name] || "bg-gray-500"
                        }`}
                      >
                        {type.type.name}
                      </span>
                    ))}
                  </div>

                  <button
                    onClick={() => removePokemon(pokemon.id)}
                    className="mt-3 text-sm font-semibold text-red-700 hover:underline dark:text-red-400"
                  >
                    Remove
                  </button>
                </>
              ) : (
                <>
                  <p className="font-semibold text-gray-500 dark:text-slate-400">
                    Slot {index + 1}
                  </p>
                  <p className="mt-2 text-sm text-gray-400">
                    Empty
                  </p>
                  <Link
                    to="/"
                    className="mt-3 text-sm font-semibold text-red-700 hover:underline dark:text-red-400"
                  >
                    Add Pokémon
                  </Link>
                </>
              )}
            </article>
          );
        })}
      </div>

      {team.length > 0 && (
        <button
          onClick={handleClearTeam}
          className="rounded-lg border border-red-600 bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
        >
          Clear Team
        </button>
      )}

      <div>
        <h2 className="text-2xl font-bold">Team Analysis</h2>

        <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-xl border border-stone-300 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Team Members
            </p>
            <p className="mt-1 text-2xl font-bold">
              {team.length} / 6
            </p>
          </div>

          <div className="rounded-xl border border-stone-300 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Average BST
            </p>
            <p className="mt-1 text-2xl font-bold">
              {team.length ? Math.round(averageBST) : "—"}
            </p>
          </div>

          <div className="rounded-xl border border-stone-300 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Type Coverage
            </p>
            <p className="mt-1 text-2xl font-bold">
              {loadingTypes ? "..." : `${coveredTypes.length} / 18`}
            </p>
          </div>

          <div className="rounded-xl border border-stone-300 bg-white p-4 dark:border-slate-700 dark:bg-[#101e36]">
            <p className="text-sm text-gray-500 dark:text-slate-400">
              Shared Weaknesses
            </p>
            <p className="mt-1 text-2xl font-bold">
              {loadingTypes ? "..." : sharedWeaknesses.length}
            </p>
          </div>
        </div>
      </div>

      <section className="rounded-xl border border-stone-300 bg-white p-5 dark:border-slate-700 dark:bg-[#101e36]">
        <h2 className="text-xl font-bold">Average Base Stats</h2>

        {team.length === 0 ? (
          <p className="mt-3 text-gray-500 dark:text-slate-400">
            Add Pokémon to see your team's average stats.
          </p>
        ) : (
          <div className="mt-4 space-y-4">
            {[
              ["hp", "HP"],
              ["attack", "Attack"],
              ["defense", "Defense"],
              ["special-attack", "Sp. Attack"],
              ["special-defense", "Sp. Defense"],
              ["speed", "Speed"]
            ].map(([key, label]) => {
              const value = averageStats[key] || 0;

              return (
                <div key={key}>
                  <div className="mb-1 flex justify-between text-sm">
                    <span className="font-semibold">{label}</span>
                    <span>{Math.round(value)}</span>
                  </div>

                  <div className="h-3 overflow-hidden rounded-full bg-stone-200 dark:bg-slate-700">
                    <div
                      className="h-full rounded-full bg-red-600"
                      style={{
                        width: `${Math.min(value / 255 * 100, 100)}%`
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="rounded-xl border border-stone-300 bg-white p-5 dark:border-slate-700 dark:bg-[#101e36]">
        <h2 className="text-xl font-bold">Super-effective Coverage</h2>

        <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
          Defending types your team's Pokémon can hit for extra damage.
        </p>

        {loadingTypes ? (
          <p className="mt-3">Loading type analysis...</p>
        ) : typeError ? (
          <p className="mt-3 text-red-600">{typeError}</p>
        ) : (
          <>
            <p className="mt-3 font-semibold">
              Covered: {coveredTypes.length} / 18
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {coveredTypes.map(type => (
                <span
                  key={type}
                  className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white ${
                    typeColors[type]
                  }`}
                >
                  {type}
                </span>
              ))}
            </div>

            <p className="mt-5 font-semibold">
              Uncovered: {uncoveredTypes.length} / 18
            </p>

            <div className="mt-3 flex flex-wrap gap-2">
              {uncoveredTypes.map(type => (
                <span
                  key={type}
                  className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white opacity-50 ${
                    typeColors[type]
                  }`}
                >
                  {type}
                </span>
              ))}
            </div>
          </>
        )}
      </section>

      <section className="rounded-xl border border-stone-300 bg-white p-5 dark:border-slate-700 dark:bg-[#101e36]">
        <h2 className="text-xl font-bold">Shared Weaknesses</h2>

        <p className="mt-2 text-sm text-gray-600 dark:text-slate-300">
          Attacking types that deal extra damage to at least two team members.
        </p>

        {loadingTypes ? (
          <p className="mt-3">Loading type analysis...</p>
        ) : typeError ? (
          <p className="mt-3 text-red-600">{typeError}</p>
        ) : sharedWeaknesses.length > 0 ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {sharedWeaknesses.map(type => (
              <span
                key={type}
                className={`rounded-full px-3 py-1 text-sm font-semibold capitalize text-white ${
                  typeColors[type]
                }`}
              >
                {type}
              </span>
            ))}
          </div>
        ) : (
          <p className="mt-3 text-gray-500 dark:text-slate-400">
            No shared weaknesses found.
          </p>
        )}
      </section>
    </section>
  );
}