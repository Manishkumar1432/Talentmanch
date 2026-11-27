import { useCallback, useState } from 'react';
import { useFocusEffect } from 'expo-router';
import { apiRequest, mapApiPerson } from '../api';
import { students, teachers } from '../data/people';
import { useSession } from '../context/SessionContext';

function rankMatches(people, user) {
  const subject = user.subject?.toLowerCase() || '';
  const topics = (user.topics || []).map((topic) => topic.toLowerCase());
  const budgetMin = Number(user.minAmount);
  const budgetMax = Number(user.maxAmount);
  return [...people].sort((left, right) => {
    const score = (person) => {
      let value = 0;
      if (subject && person.subject?.toLowerCase() === subject) value += 4;
      else if (subject && person.subject?.toLowerCase().includes(subject)) value += 2;
      const otherTopics = (person.topics || []).map((topic) => topic.toLowerCase());
      value += topics.filter((topic) => otherTopics.some((other) => other.includes(topic) || topic.includes(other))).length;
      if (Number.isFinite(budgetMin) && Number.isFinite(budgetMax) && person.minAmount != null) {
        const overlaps = person.minAmount <= budgetMax && person.maxAmount >= budgetMin;
        if (overlaps) value += 1;
      }
      return value;
    };
    return score(right) - score(left);
  });
}

export function usePeople(role, query = '') {
  const { isAuthenticated, user } = useSession();
  const [remoteState, setRemoteState] = useState({ key: '', people: [], error: '' });
  const key = `${role}:${query}`;
  const demoPeople = role === 'teacher' ? teachers : students;
  const filteredDemo = demoPeople.filter((person) => `${person.name} ${person.subject} ${person.topics.join(' ')}`.toLowerCase().includes(query.toLowerCase()));

  useFocusEffect(useCallback(() => {
    let active = true;
    if (!isAuthenticated) return () => { active = false; };
    setRemoteState((current) => ({ ...current, key: '' }));
    apiRequest(`/people?role=${role}`)
      .then((result) => {
        if (active) setRemoteState({
          key,
          people: rankMatches(result.people.map(mapApiPerson).filter((person) => `${person.name} ${person.subject} ${(person.topics || []).join(' ')}`.toLowerCase().includes(query.toLowerCase())), user),
          error: '',
        });
      })
      .catch((requestError) => {
        if (active) setRemoteState({ key, people: [], error: requestError.message });
      });

    return () => { active = false; };
  }, [isAuthenticated, key, query, role, user]));

  const isCurrent = remoteState.key === key;
  return {
    people: isAuthenticated ? (isCurrent ? remoteState.people : []) : rankMatches(filteredDemo, user),
    loading: isAuthenticated && !isCurrent,
    error: isAuthenticated && isCurrent ? remoteState.error : '',
  };
}