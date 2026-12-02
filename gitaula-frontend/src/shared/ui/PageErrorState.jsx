import { ErrorState } from './ErrorState.jsx';
import { NotFoundContent } from './NotFoundContent.jsx';
/**
 * Error for the main resource of a page. Missing and forbidden resources look the
 * same, so the page does not reveal whether something exists without access.
 */
export function PageErrorState({ error, retry }) {
  if ([403, 404].includes(error?.status)) return <NotFoundContent detail={error.message} />;
  return <ErrorState error={error} retry={retry} />;
}
