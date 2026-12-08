import { BaseService } from 'src/base/services/base.service';
import { Component, Injector, OnInit } from '@angular/core';
import { AttendanceController } from 'src/base/APIs/AttendanceController';
import { HttpService } from 'src/base/services/http.service';

@Component({
  selector: 'app-check-in-check-out',
  templateUrl: './check-in-check-out.component.html',
  styleUrls: ['./check-in-check-out.component.scss'],
})
export class CheckInCheckOutComponent extends BaseService implements OnInit {
  status: string = '';
  constructor(
    public override injector: Injector,
    private httpService: HttpService
  ) {
    super(injector);
  }

  ngOnInit() {
    this.checkStatus();
  }

  getUserLocation(): Promise<GeolocationCoordinates> {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        return reject('Geolocation is not supported by your browser.');
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve(position.coords);
          this.log(position.coords);
        },
        (error) => {
          reject(`Geolocation error: ${error.message}`);
        }
      );
    });
  }

  log(coords: GeolocationCoordinates) {
    var data: any = {
      status: this.status,
      latitude: coords.latitude,
      longitude: coords.longitude,
      isMock: false,
      batteryPercentage: 0,
      isLocationOn: true,
      isWifiOn: true,
      signalStrength: 0,
    };

    this.httpService.POST(AttendanceController.checkInOut, data).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.status = res.data.status;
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

  checkStatus() {
    this.httpService.GET(AttendanceController.checkStatus).subscribe({
      next: (res) => {
        if (res.isSuccess) {
          //this.spinnerService.hide();
          //this.swalService.alertWithSuccess(res.message ?? '');
          this.status = res.data.status;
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
}
