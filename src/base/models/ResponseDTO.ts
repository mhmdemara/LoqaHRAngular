export class ResponseDTO {
  isSuccess: boolean = true;
  message: string = '';
  error: any = null;
  data: any = null;
  dataPages?: any = null;
}
