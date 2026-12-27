import { Badge } from '../../components/ui/Badge';
import { MATCH_STATUS, type MatchStatus } from './api';

export const MatchStatusBadge = ({ status }: { status: MatchStatus }) => (
  <Badge tone={MATCH_STATUS[status].tone}>{MATCH_STATUS[status].label}</Badge>
);
