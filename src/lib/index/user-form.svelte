<script lang="ts">
	import { user } from '#lib/stores/user';
	import { Col, Input, Label, Row } from '@sveltestrap/sveltestrap';

	const MIN_AGE = 18;

	const ageError = $derived(
		$user.age === null || $user.age === undefined
			? 'Inserisci la tua età'
			: $user.age < MIN_AGE
				? 'Devi essere almeno maggiorenne per poter acquistare una casa'
				: undefined
	);
</script>

<Row class="mb-2">
	<Label class="col-sm-4" for="user-age">Età acquirente</Label>
	<Col sm="6">
		<Input
			id="user-age"
			type="number"
			min={MIN_AGE}
			valid={!ageError}
			invalid={!!ageError}
			bind:value={$user.age}
			placeholder="Inserisci la tua età"
			feedback={ageError ? [ageError] : undefined} />
	</Col>
</Row>
