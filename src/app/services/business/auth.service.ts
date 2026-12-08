import { Injectable } from '@angular/core';
import { Router } from '@angular/router';
import { jwtDecode } from 'jwt-decode';
import { LocalStorageEnum } from 'src/base/enums/LocalStorageEnum';
import { PermissionService } from './permission.service';

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  constructor(
    private router: Router,
    private PermissionsService: PermissionService
  ) {}

  Logout() {
    localStorage.removeItem(LocalStorageEnum.displayDirection);
    localStorage.removeItem(LocalStorageEnum.languageDirection);
    localStorage.removeItem(LocalStorageEnum.app_user);
    localStorage.removeItem(LocalStorageEnum.tenantId);
    localStorage.removeItem(LocalStorageEnum.Access_Token);
    localStorage.removeItem(LocalStorageEnum.roles);
    this.router.navigateByUrl('/authentication/login');
  }

  checkIfRoleExists(roles: string[]): boolean {
    var stringRoles: string = localStorage.getItem(LocalStorageEnum.roles);
    if (stringRoles) {
      var userRoles: string[] = JSON.parse(stringRoles);
      if (roles.some((x) => userRoles.includes(x))) return true;
    }
    return false;
  }

  logout() {
    localStorage.removeItem(LocalStorageEnum.displayDirection);
    localStorage.removeItem(LocalStorageEnum.languageDirection);
    localStorage.removeItem(LocalStorageEnum.Access_Token);
    localStorage.removeItem(LocalStorageEnum.tenantId);
    localStorage.removeItem(LocalStorageEnum.app_user);
    localStorage.removeItem(LocalStorageEnum.roles);
    this.router.navigateByUrl('/authentication/login');
  }

  storeUserDateAndToken(data: any) {
    localStorage.setItem(LocalStorageEnum.Access_Token, data.token);
    localStorage.setItem(LocalStorageEnum.tenantId, data.tenantId);
    localStorage.setItem(LocalStorageEnum.app_user, JSON.stringify(data));
    localStorage.setItem(LocalStorageEnum.roles, JSON.stringify(data.userRoles));
    //this.DecodeToken();
  }

  DecodeToken() {
    var decoded: any = jwtDecode(
      localStorage.getItem(LocalStorageEnum.Access_Token)
    );
    if (decoded) {
      //this.user = JSON.parse(decoded['User']);
      //localStorage.setItem(LocalStorageEnum.app_user, JSON.stringify(this.user));
      //this._loggedInUser.next(this.user);
      this.PermissionsService.AddPermissions(
        decoded['Roles'] ? decoded['Roles'] : ''
      );
      this.storeUserDate(decoded);
      this.PermissionsService.GetPermissions();
    }
  }

  storeUserDate(data: any) {
    //localStorage.setItem(LocalStorageEnum.app_user, JSON.stringify(data));
    localStorage.setItem(LocalStorageEnum.userId, data['UserId']);
  }

  GetUserData(): any {
    if (localStorage.getItem(LocalStorageEnum.app_user))
      return JSON.parse(localStorage.getItem(LocalStorageEnum.app_user));
    else return null;
  }

  RemoveUserData() {
    localStorage.removeItem(LocalStorageEnum.app_user);
    localStorage.removeItem(LocalStorageEnum.Access_Token);
    localStorage.removeItem(LocalStorageEnum.Roles);
  }
}
