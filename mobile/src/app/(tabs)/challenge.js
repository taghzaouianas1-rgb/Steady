import { useState } from 'react';
import { Button, Card, Loading, Notice, Screen, Txt } from '../../components/ui';
import { api } from '../../lib/api';
import { prettyDate } from '../../lib/dates';
import { useResource } from '../../lib/useResource';

export default function Challenge() {
  const { data, loading, error, reload } = useResource('/progress');
  const [problem, setProblem] = useState('');
  const c = data?.challenge;

  async function run(path) {
    setProblem('');
    try {
      await api(path, { method: 'POST' });
      await reload();
    } catch (e) {
      setProblem(e.message);
    }
  }

  return (
    <Screen title="Challenge" onRefresh={reload}>
      {!data && (loading ? <Loading /> : <Notice color="danger">{error}</Notice>)}
      {c && (
        <Card>
          <Txt variant="title">{c.title}</Txt>
          {c.status === 'draft' && <Txt color="secondary">Ready when you are. It starts only when you say so.</Txt>}
          {c.status === 'active' && <Txt>Day {c.day} of 30</Txt>}
          {c.start_date && <Txt variant="footnote" color="secondary">{prettyDate(c.start_date)} → {prettyDate(c.end_date)}</Txt>}
          {c.status === 'completed' && (
            <>
              <Txt variant="headline">30 days complete 🎉</Txt>
              <Txt>You completed {data.completionRate ?? 0}% of your scheduled habits.</Txt>
              <Txt>Longest streak: {data.streak.longest} days.</Txt>
            </>
          )}
          {c.status === 'draft' && <Button label="Start my 30 days" onPress={() => run(`/challenges/${c.id}/activate`)} />}
          {c.status === 'completed' && <Button label="Prepare another 30 days" onPress={() => run('/challenges')} />}
        </Card>
      )}
      {problem ? <Notice color="danger">{problem}</Notice> : null}
      <Card>
        <Txt variant="headline">Do it together</Txt>
        <Txt color="secondary">Partner invitations are not built yet. When they are, your habits stay private unless you choose to share them.</Txt>
      </Card>
    </Screen>
  );
}
