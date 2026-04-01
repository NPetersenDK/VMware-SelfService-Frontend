# VMware SelfService VM Frontend
Frontend for the Selfservice portal for your organization. 

Welcome to your new SelfService Portal! Have you wanted to get rid of cases and tickets for VM Provisioning? And are the toolings you can buy and set up too expensive and high maintenance? 

Then this is the right place for you! With this SelfService Portal, your users can create VMs on their own, and you can set up the rules for how and where they can create them.

It is built on top of 2 main components:
- A Frontend (this) that users and admins can log in to and manage their VMs and the rules for creating them. It is built on plain HTML and Node. The HTML is using Bootstrap for styling.
- An API that the frontend calls to get the data and perform the actions. The API is built on top of Azure Functions (don't worry, they can run in a Docker container on-premises) and is available here: [VMware-SelfService-Backend](https://github.com/NPetersenDK/VMware-SelfService-Backend)

The frontend should be deployed to a Azure Static WebApp in the Standard Pricing tier. This is because the Standard Pricing tier allows you to use a custom domain and have more control over the authentication and authorization.

This also means when its configured everything authentication and authorization is handled by Azure Static WebApps. 

### Users
- A user can log in with their Entra ID account and create a VM in the SelfService portal.
- A user can see all their VMs in the SelfService portal

### Admins
- Can see all VMS created by users in the SelfService portal
- An admin can define the following rules for creating VMs:
  - Where the VMs can be created
    - Cluster
    - Network
    - Storage
    - Templates
      - Cloud Init templates
      - VM templates
  - The size of the VMs that can be created

Everything the admin does goes into an Azure Table Storage, and the API reads from there to know how to create the VMs and what to show in the frontend.

## Architecture
The architecture of the SelfService Portal is as follows:
- The frontend is built on plain HTML and Node. The HTML is using Bootstrap for styling. It is deployed to an Azure Static WebApp in the Standard Pricing tier.
- The API is built on top of Azure Functions that should run in a Docker container close to your vCenter. The API is responsible for handling the requests from the frontend and performing the actions on the vCenter. It also reads and writes to the Azure Table Storage to get and set the rules for creating VMs.
- The Azure Table Storage is used to store the rules for creating VMs and the information about the VMs created by the users.
- The authentication and authorization for the frontend is handled by Azure Static WebApps, and the API is protected by an API Key that is handled in the Azure Functions that is provided to the Static WebApp in a Key Vault or as a secret in the Static WebApp.
- The API uses PowerShell to interact with the vCenter and perform the actions on the VMs. This also gives the opportunity to make others consume the API and use it in their own scripts and tools.

## Disclaimer
This is a sample project and should not be used in production as is. It is meant to be a starting point for you to build your own SelfService Portal. It is not meant to be a fully functional and secure solution. Please make sure to review the code and make any necessary changes before using it in production.

It is also heavily created using Github Copilot, so there might be some code that is not optimal or secure. Please make sure to review the code and make any necessary changes before using it in production.


## Pictures

### Self-Service

#### Create VM (empty form)
![Create VM form](docs/screenshots/selfservice/create-vm.png)

#### Create VM (filled form)
![Create VM form filled](docs/screenshots/selfservice/create-vm-form-filled.png)

#### My Virtual Machines
![My VMs list](docs/screenshots/selfservice/list-my-vms.png)

## Video showing the SelfService Portal in action
[![Video showing the SelfService Portal in action](https://img.youtube.com/vi/CJ7mupdZHSo/0.jpg)](https://www.youtube.com/watch?v=CJ7mupdZHSo)

## Related

- **Backend**: [NPetersenDK/VMware-SelfService-Backend](https://github.com/NPetersenDK/VMware-SelfService-Backend)