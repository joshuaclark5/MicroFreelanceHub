const fs=require('fs'),cp=require('child_process'),assert=require('assert/strict'),Stripe=require('stripe');
const root='C:/Users/joshu/mfh-private-backups/provider-integrations';
function client(){
 const command="Add-Type -AssemblyName System.Security; [Console]::Write([Text.Encoding]::UTF8.GetString([System.Security.Cryptography.ProtectedData]::Unprotect([IO.File]::ReadAllBytes('"+root+"/parent-stripe-test-20261130.dpapi'),$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser)))";
 const key=cp.execFileSync('powershell.exe',['-NoProfile','-NonInteractive','-Command',command],{encoding:'utf8',windowsHide:true}).trim();
 assert.match(key,/^sk_test_[A-Za-z0-9]+$/);
 return {stripe:new Stripe(key,{apiVersion:'2023-10-16',maxNetworkRetries:1,timeout:25000}),key};
}
module.exports={client,root};
