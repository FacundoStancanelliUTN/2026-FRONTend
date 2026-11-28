import { useSearchParams } from 'react-router-dom';

// A section is part of the URL so links, reload and browser history keep the same location.
export function useSectionNavigation(sections) {
  const [params, setParams] = useSearchParams();
  const selected = sections.includes(params.get('seccion')) ? params.get('seccion') : sections[0];
  return [
    selected,
    (section) =>
      setParams((previous) => {
        const next = new URLSearchParams(previous);
        if (section === sections[0]) next.delete('seccion');
        else next.set('seccion', section);
        return next;
      }),
  ];
}
