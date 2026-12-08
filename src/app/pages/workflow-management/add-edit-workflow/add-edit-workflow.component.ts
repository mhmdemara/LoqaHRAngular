import { CdkDragDrop } from '@angular/cdk/drag-drop';
import { DatePipe } from '@angular/common';
import { AfterViewInit, Component, Injector, OnInit } from '@angular/core';
import {
  FormGroup,
  FormBuilder,
  FormControl,
  Validators,
  FormArray,
} from '@angular/forms';
import { MatDialog } from '@angular/material/dialog';
import { AccountController } from 'src/base/APIs/AccountController';
import { UserController } from 'src/base/APIs/UserController';
import { WorkflowTypeController } from 'src/base/APIs/WorkflowTypeController';
import { WorkflowLevels } from 'src/base/data/WorkflowLevels';
import { WorkflowAssignedLevels } from 'src/base/data/WorkflowAssignedLevels';
import { BaseService } from 'src/base/services/base.service';
import { HttpService } from 'src/base/services/http.service';
import { lastStepMustBeFinalValidator } from 'src/base/validators/lastStepMustBeFinalValidator';
import { QueryParamDTO } from 'src/base/models/QueryParamDTO';
import { WorkflowAssignedLevelsEnum } from 'src/base/enums/WorkflowAssignedLevelsEnum';
import { MatAutocompleteSelectedEvent } from '@angular/material/autocomplete';
import { startWith, map } from 'rxjs/operators';
import { forkJoin, Observable } from 'rxjs';
import { AlertService } from 'src/base/services/alert.service';

@Component({
  selector: 'app-add-edit-workflow',
  templateUrl: './add-edit-workflow.component.html',
  styleUrls: ['./add-edit-workflow.component.scss'],
})
export class AddEditWorkflowComponent
  extends BaseService
  implements OnInit, AfterViewInit
{
  form: FormGroup = null;
  id: any = null;
  workflowAssignedLevels: any[] = WorkflowAssignedLevels;
  workflowLevels: any[] = WorkflowLevels;
  roles: any[] = [];
  users: any[] = [];
  filteredOptions: Observable<any[]>;
  // Array to hold filtered options for each step
  filteredUsersOptions: Observable<any[]>[] = [];
  //workflowTypes: any[] = [];
  item: any;
  constructor(
    public override injector: Injector,
    public dialog: MatDialog,
    private httpService: HttpService,
    private fb: FormBuilder,
    private datePipe: DatePipe,
    private alert: AlertService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.getRouteSnapshot();
    this.initForm();
    this.setupFilteredOptions(0);
  }

  getRouteSnapshot() {
    this.id = this.activatedRoute.snapshot.paramMap.get('id');
    if (this.id == 'new') {
      // FIX: roles / users were only loaded in edit mode
      this.getLookups();
    } else {
      //Get user by id endpoint
      this.getById();
    }
  }

  ngAfterViewInit() {}

  initForm() {
    this.form = this.fb.group({
      name: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      targetEntity: new FormControl<string>(
        '',
        Validators.compose([Validators.required])
      ),
      workflowSteps: new FormArray(
        [this.AddWorkflowStep()],
        [lastStepMustBeFinalValidator()]
      ),
    });
  }

  getLookups() {
    //this.getWorkflowTypeDDL();
    // Create observables for both requests
    const rolesRequest = this.httpService.GET(AccountController.getAllRoles);
    const usersRequest = this.httpService.GET(UserController.getAllUsersDDL);

    // Use forkJoin to wait for both requests to complete
    forkJoin([rolesRequest, usersRequest]).subscribe({
      next: ([rolesRes, usersRes]) => {
        if (rolesRes.isSuccess) {
          this.roles = rolesRes.data;
        }

        if (usersRes.isSuccess) {
          this.users = usersRes.data;
          this.initializeAllFilteredOptions();

          // Now that users are loaded, if we have an item to edit, set the form data
          if (this.item) {
            this.setFormData();
          }
        }
      },
      error: (error) => {
        // Handle error
      },
    });
  }

  AddWorkflowStep() {
    const stepGroup = this.fb.group({
      id: new FormControl<number>(0),
      type: new FormControl<number>(
        null,
        Validators.compose([Validators.required])
      ),
      assignedTo: new FormControl<number | string>(
        null,
        Validators.compose([Validators.required])
      ),
      isFinalStep: new FormControl<boolean>(
        false,
        Validators.compose([Validators.required])
      ),
      order: new FormControl<number>(0),
      // NEW: run-time condition (empty = the step always applies)
      condition: new FormControl<string>(''),
      // time to act (hours, empty = company default) and escalation to the approver's manager
      slaHours: new FormControl<number | null>(null, [Validators.min(1), Validators.max(720)]),
      escalateToManager: new FormControl<boolean>(false),
      // Add a search control for autocomplete
      userSearch: new FormControl<string>(''),
    });

    return stepGroup;
  }

  GetWorkflowStep(form: any) {
    return form.controls.workflowSteps.controls;
  }

  AddNewWorkflowStep() {
    const control = <FormArray>this.form.get('workflowSteps');
    control.push(this.AddWorkflowStep());

    // Setup filtered options for the new step
    this.setupFilteredOptions(control.length - 1);
  }

  RemoveWorkflowStep(index: number) {
    const control = <FormArray>this.form.get('workflowSteps');
    control.removeAt(index);
    // Remove the filtered options for this index
    this.filteredUsersOptions.splice(index, 1);
  }

  get workflowSteps(): FormArray {
    return this.form.get('workflowSteps') as FormArray;
  }

  drop(event: any) {
    if (event.previousIndex === event.currentIndex) {
      return;
    }
    // FIX: the old code rebuilt the FormArray with fb.array(), which dropped the
    // "last step must be final" validator. Move the control inside the same FormArray instead.
    const steps = this.workflowSteps;
    const moved = steps.at(event.previousIndex);
    steps.removeAt(event.previousIndex);
    steps.insert(event.currentIndex, moved);

    const movedFilteredOption = this.filteredUsersOptions.splice(event.previousIndex, 1)[0];
    this.filteredUsersOptions.splice(event.currentIndex, 0, movedFilteredOption);

    this.form.updateValueAndValidity();
  }

  getAllRoles() {
    // this.spinnerService.show();
    this.httpService.GET(AccountController.getAllRoles).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.roles = res.data;
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  getById() {
    // this.spinnerService.show();
    var queryParams: QueryParamDTO[] = [{ key: 'id', value: this.id }];
    this.httpService
      .GET(WorkflowTypeController.getById, queryParams)
      .subscribe({
        next: (res) => {
          if (res.isSuccess) {
            //this.spinnerService.hide();
            //this.swalService.alertWithSuccess(res.message ?? '');
            this.item = res.data;
            this.getLookups();
            //this.setFormData();
          } else {
            //this.swalService.alertWithError(res.message ?? '');
          }
          //this.spinnerService.hide();
        },
        error: (error: Error) => {
          // this.swalService.alertWithError();
          // this.spinnerService.hide();
        },
      });
  }

  getAllUsers() {
    // this.spinnerService.show();
    this.httpService.GET(UserController.getAllUsersDDL).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.users = res.data;

          // Re-initialize filtered options for all steps
          this.initializeAllFilteredOptions();
        } else {
          //this.swalService.alertWithError(res.message ?? '');
        }
        //this.spinnerService.hide();
      },
      error: (error: Error) => {
        // this.swalService.alertWithError();
        // this.spinnerService.hide();
      },
    });
  }

  displayFn(user: any): string {
    if (!user) return '';

    // If user is an object with name property
    if (typeof user === 'object' && user.name) {
      return user.name;
    }

    // If user is a number (ID), find the user in the array
    if (typeof user === 'number') {
      const foundUser = this.users.find((u) => u.id === user);
      return foundUser ? foundUser.name : '';
    }

    // If it's already a string, return it
    if (typeof user === 'string') {
      return user;
    }

    return '';
  }

  private _filter(value: any): any[] {
    if (!value) return this.users.slice();

    const filterValue =
      typeof value === 'string'
        ? value.toLowerCase()
        : value.name
        ? value.name.toLowerCase()
        : '';

    return this.users.filter((option: any) =>
      option.name.toLowerCase().includes(filterValue)
    );
  }

  // Setup filtered options for a specific step
  setupFilteredOptions(index: number) {
    const step = this.workflowSteps.at(index);
    const searchControl = step.get('userSearch');

    if (searchControl) {
      const filteredOptions = searchControl.valueChanges.pipe(
        startWith(''),
        map((value) => {
          // Get the search term - could be string or object
          const searchTerm =
            typeof value === 'string'
              ? value
              : value && typeof value === 'object'
              ? value.name
              : '';
          return searchTerm ? this._filter(searchTerm) : this.users.slice();
        })
      );

      // Store in array at the correct index
      this.filteredUsersOptions[index] = filteredOptions;
    }
  }

  // Initialize filtered options for all existing steps
  initializeAllFilteredOptions() {
    const stepsCount = this.workflowSteps.length;
    this.filteredUsersOptions = [];

    for (let i = 0; i < stepsCount; i++) {
      this.setupFilteredOptions(i);
    }
  }

  // Handle user selection from autocomplete
  onUserSelected(event: MatAutocompleteSelectedEvent, index: number) {

    const selectedUser = event.option.value;
    const step = this.workflowSteps.at(index);

    step.get('assignedTo').setValue(selectedUser.id);
    step.get('userSearch').setValue(selectedUser.name);
  }

  checkType(event: any, index: number) {
    const step = this.workflowSteps.at(index);
    const assignedToControl = step.get('assignedTo');
    const userSearchControl = step.get('userSearch');

    assignedToControl.setValue(null);
    if (userSearchControl) {
      userSearchControl.setValue('');
    }

    assignedToControl.updateValueAndValidity();
  }

  // getWorkflowTypeDDL() {
  //   // this.spinnerService.show();
  //   this.httpService.GET(WorkflowTypeController.getDDL).subscribe({
  //     next: (res) => {
  //       if (res.isSuccess) {
  //         //this.spinnerService.hide();
  //         //this.swalService.alertWithSuccess(res.message ?? '');
  //         this.workflowTypes = res.data;
  //       } else {
  //         //this.swalService.alertWithError(res.message ?? '');
  //       }
  //       //this.spinnerService.hide();
  //     },
  //     error: (error: Error) => {
  //       // this.swalService.alertWithError();
  //       // this.spinnerService.hide();
  //     },
  //   });
  // }

  // Update the form when loading existing data
  setFormData() {
    this.form.patchValue({
      name: this.item.name,
      targetEntity: this.item.targetEntity,
    });

    var steps = this.form.get('workflowSteps') as FormArray;

    // Clear existing steps first
    while (steps.length > 0) {
      steps.removeAt(0);
    }

    // Add steps for each workflow step
    this.item.workflowSteps?.forEach((element: any, index: number) => {
      this.AddNewWorkflowStep();
      const stepType = this.updateType(element);
      const assignedToValue = this.updateAssignedTo(stepType, element);

      steps.at(index).patchValue({
        id: element.id,
        type: stepType,
        assignedTo: assignedToValue,
        isFinalStep: element.isFinalStep,
        order: element.stepOrder,
        condition: element.condition ?? '',
        slaHours: element.slaHours ?? null,
        escalateToManager: !!element.escalateToManager,
      });

      // If it's a user type, set the search control with user name
      if (stepType === WorkflowAssignedLevelsEnum.user && assignedToValue) {
        const user = this.users.find((u) => u.id === assignedToValue);
        if (user) {
          steps.at(index).get('userSearch').setValue(user.name);
        }
      }
    });

    this.form.updateValueAndValidity();
  }

  updateType(step: any): number {
    if (step.specificUserId) return WorkflowAssignedLevelsEnum.user;
    else if (step.managerLevel) return WorkflowAssignedLevelsEnum.level;
    else if (step.role) return WorkflowAssignedLevelsEnum.role;
    else return 0;
  }

  updateAssignedTo(type: number, item: any): any {
    switch (type) {
      case WorkflowAssignedLevelsEnum.user:
        return item.specificUserId;
      case WorkflowAssignedLevelsEnum.level:
        return item.managerLevel;
      case WorkflowAssignedLevelsEnum.role:
        return item.role;
      default:
        return null;
    }
  }

  // checkType(event: any, index: number) {
  //   const step = this.workflowSteps.at(index).get('assignedTo');
  //   step.setValue(null);
  //   step.updateValueAndValidity();
  // }

  back() {
    this.router.navigateByUrl('/workflow-management/list');
  }

  submit() {
    // this.spinnerService.show();
    var formValue: any = this.form.value;
    var body: any = {
      typeId: Number(this.id),
      workflowSteps: [],
    };

    var workflowSteps: any[] = [];
    formValue.workflowSteps.forEach((element: any, index: number) => {
      var workflowStep: any = {
        stepOrder: index + 1,
        isFinalStep: element.isFinalStep,
        role:
          element.type == WorkflowAssignedLevelsEnum.role
            ? element.assignedTo
            : null,
        specificUserId:
          element.type == WorkflowAssignedLevelsEnum.user
            ? element.assignedTo
            : null,
        managerLevel:
          element.type == WorkflowAssignedLevelsEnum.level
            ? element.assignedTo
            : null,
        // FIX: was the literal 'string' for every step (now rejected by the API as an invalid condition)
        condition: element.condition?.trim() || null,
        slaHours: element.slaHours ? Number(element.slaHours) : null,
        escalateToManager: !!element.slaHours && !!element.escalateToManager,
      };
      workflowSteps.push(workflowStep);
    });

    body.workflowSteps = workflowSteps;

    this.httpService.POST(WorkflowTypeController.create, body).subscribe((res) => {
      // the API returns 200 with isSuccess=false and the validation list in data
      if (!res.isSuccess && Array.isArray(res.data)) res.error = res.data;
      if (this.alert.fromResponse(res, 'workflow.addWorkflow.savedAsNewVersion')) this.back();
    });
  }
}
