import { AbstractControl, ValidationErrors, ValidatorFn, FormArray } from '@angular/forms';

export function lastStepMustBeFinalValidator(): ValidatorFn {
  return (control: AbstractControl): ValidationErrors | null => {
    const formArray = control as FormArray;

    if (!formArray || formArray.length === 0) return null;

    const lastStep = formArray.at(formArray.length - 1);

    if (lastStep.get('isFinalStep')?.value !== true) {
      return { lastStepNotFinal: true };
    }

    return null;
  };
}
