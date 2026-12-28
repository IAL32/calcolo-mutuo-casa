<script lang="ts">
	import { activeLaws } from '#lib/stores/active-laws';
	import { FormGroup, Input } from '@sveltestrap/sveltestrap';
</script>

<FormGroup>
	<Input
		id="dl-73-2021"
		name="dl-73-2021"
		type="checkbox"
		bind:checked={$activeLaws.dl_73_2021}
		label="DL 73/2021, art. 64" />
</FormGroup>
