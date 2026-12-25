export const API_URL='/__recon_qa/api';
export const userPool={};
export const getCurrentUser=()=>document.cookie.includes('recon_qa_login=1')?{getUsername:()=>'qa@example.test'}:null;
const payload={sub:'local-mobile-qa',email:'qa@example.test',email_verified:true};
export const getSession=async()=>({isValid:()=>true,getIdToken:()=>({decodePayload:()=>payload,getJwtToken:()=>'offline-fixture'})});
export const getIdToken=()=> 'offline-fixture';
export const getCognitoUser=()=>null;
export const getAuthDetails=()=>null;
