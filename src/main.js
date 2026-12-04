const heading=document.querySelector("#heading");
const labels={overview:"Vue d'ensemble",agents:"Agents IA",providers:"Fournisseurs IA",missions:"Missions",usage:"Tokens et quotas"};
document.querySelectorAll("[data-page]").forEach(button=>button.addEventListener("click",()=>{const page=button.dataset.page;heading.textContent=labels[page]||labels.overview;document.querySelectorAll("nav button").forEach(item=>item.classList.toggle("active",item.dataset.page===page));}));
/* Provider status is intentionally not simulated. A backend health check is required. */