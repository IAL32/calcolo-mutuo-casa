<script lang="ts">
	import { PeriodType } from '#lib/enums';
	import { PeriodTypeHelper } from '#lib/helpers/EnumHelper';
	import { house } from '#lib/stores/house';
	import { mortgage } from '#lib/stores/mortgage';
	import {
		Col,
		FormGroup,
		FormText,
		Input,
		InputGroup,
		InputGroupText,
		Label,
		Row
	} from '@sveltestrap/sveltestrap';

	const MAX_YEARS = 30;
	const MAX_MONTHS = 360;

	const maxTime = $derived($mortgage.period === PeriodType.YEARS ? MAX_YEARS : MAX_MONTHS);

	const totalError = $derived(
		!($mortgage.total >= 2)
			? 'Inserisci un importo di almeno 2 €'
			: $mortgage.total > $house.totalPrice
				? 'Il mutuo non può superare il prezzo della casa'
				: undefined
	);
	const timeError = $derived(
		!($mortgage.time >= 1) ? 'Inserisci una durata di almeno 1' : undefined
	);
	const tanError = $derived(
		!($mortgage.tan >= 0) ? 'Inserisci un tasso valido (zero o più)' : undefined
	);

	const mortgagePercent = $derived(
		$house.totalPrice ? parseFloat((($mortgage.total / $house.totalPrice) * 100).toFixed(2)) : 0
	);
	const mortgageDownPayment = $derived($house.totalPrice - $mortgage.total);

	const inputValue = (e: Event) => Number((e.target as HTMLInputElement).value) || 0;

	function handleMortgageTotalChange(e: Event) {
		$mortgage.total = inputValue(e);
	}

	function handleMortgagePercentChange(e: Event) {
		const percent = Math.min(Math.max(inputValue(e), 0), 100);
		$mortgage.total = parseFloat(($house.totalPrice * (percent / 100)).toFixed(2));
	}

	function handleMortgageDownPaymentChange(e: Event) {
		$mortgage.total = $house.totalPrice - inputValue(e);
	}

	// Keep the duration within the allowed maximum, also when the unit changes
	$effect(() => {
		if ($mortgage.time > maxTime) $mortgage.time = maxTime;
	});
</script>

<Row>
	<Col>
		<FormGroup row>
			<Label for="mortgage-total">Valore</Label>
			<Col sm="10">
				<InputGroup>
					<InputGroupText>&euro;</InputGroupText>
					<Input
						id="mortgage-total"
						name="mortgage-total"
						type="number"
						valid={!totalError}
						invalid={!!totalError}
						feedback={totalError}
						oninput={handleMortgageTotalChange}
						value={$mortgage.total}
						step={1000}
						max={$house.totalPrice}
						placeholder="Inserisci il valore del mutuo da richiedere" />
				</InputGroup>
			</Col>
		</FormGroup>
	</Col>
	<Col>
		<FormGroup row>
			<Label for="mortgage-percent">percentuale</Label>
			<Col sm="8">
				<InputGroup>
					<InputGroupText>&percnt;</InputGroupText>
					<Input
						id="mortgage-percent"
						name="mortgage-percent"
						type="number"
						oninput={handleMortgagePercentChange}
						value={mortgagePercent}
						step={1}
						min={0}
						max={100}
						placeholder="Percentuale del mutuo" />
				</InputGroup>
			</Col>
		</FormGroup>
		<FormGroup row>
			<Label for="mortgage-downpayment">anticipo</Label>
			<Col sm="8">
				<InputGroup>
					<InputGroupText>&euro;</InputGroupText>
					<Input
						id="mortgage-downpayment"
						name="mortgage-downpayment"
						type="number"
						oninput={handleMortgageDownPaymentChange}
						value={mortgageDownPayment}
						step={1000}
						min={0}
						placeholder="Anticipo" />
				</InputGroup>
			</Col>
		</FormGroup>
	</Col>
</Row>
<FormGroup row>
	<Label for="mortgage-time">Tempo</Label>
	<Col sm="5">
		<Input
			id="mortgage-period"
			name="mortgage-period"
			type="select"
			aria-label="Unità di misura della durata"
			bind:value={$mortgage.period}>
			<option value={PeriodType.MONTHS}>{PeriodTypeHelper.toString(PeriodType.MONTHS)}</option>
			<option value={PeriodType.YEARS}>{PeriodTypeHelper.toString(PeriodType.YEARS)}</option>
		</Input>
	</Col>
	<Col sm="5">
		<Input
			id="mortgage-time"
			name="mortgage-time"
			type="number"
			min={1}
			max={maxTime}
			valid={!timeError}
			invalid={!!timeError}
			feedback={timeError}
			bind:value={$mortgage.time}
			placeholder="Durata del mutuo" />
	</Col>
</FormGroup>

<FormGroup row>
	<Label for="mortgage-tan">TAN</Label>
	<Col sm="10">
		<InputGroup>
			<InputGroupText>&percnt;</InputGroupText>
			<Input
				id="mortgage-tan"
				name="mortgage-tan"
				type="number"
				valid={!tanError}
				invalid={!!tanError}
				feedback={tanError}
				bind:value={$mortgage.tan}
				min={0}
				step={0.01}
				placeholder="Inserisci il TAN" />
			<FormText>
				Il Tasso Annuo Nominale (TAN) è il tasso di interesse annuo applicato al mutuo, e determina
				la rata. Non va confuso con il TAEG, che include anche spese come istruttoria, perizia e
				assicurazioni: qui questi costi sono già calcolati a parte, quindi usa il TAN. Consulta il
				sito
				<a
					href="https://www.mutuionline.it/mutuo-migliore/miglior-mutuo.asp"
					target="_blank"
					rel="noopener">
					Mutuionline.it
				</a>
				per trovare il tasso più conveniente.
			</FormText>
		</InputGroup>
	</Col>
</FormGroup>
