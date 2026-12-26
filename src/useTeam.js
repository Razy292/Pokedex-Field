import { useEffect, useState } from "react";

const storageKey = "pokedex.team.v1";
const maxTeamSize = 6;

export default function useTeam() {
  const [team, setTeam] = useState(() => {
    try {
      const savedTeam = JSON.parse(localStorage.getItem(storageKey) || "[]");
      return Array.isArray(savedTeam) ? savedTeam.slice(0, maxTeamSize) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(storageKey, JSON.stringify(team));
  }, [team]);

  function addPokemon(pokemon) {
    setTeam(currentTeam => {
      if (
        currentTeam.length >= maxTeamSize ||
        currentTeam.some(member => member.id === pokemon.id)
      ) {
        return currentTeam;
      }

      return [...currentTeam, pokemon];
    });
  }

  function removePokemon(id) {
    setTeam(currentTeam =>
      currentTeam.filter(pokemon => pokemon.id !== id)
    );
  }

  function clearTeam() {
    setTeam([]);
  }

  return { team, addPokemon, removePokemon, clearTeam };
}