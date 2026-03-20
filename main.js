document.addEventListener('DOMContentLoaded', () => {
    // --- NOTIFICATION SYSTEM ---
    const createToast = (message, type = 'info') => {
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <div class="toast-content">
                <span class="toast-icon">${type === 'success' ? '✓' : '◈'}</span>
                <span class="toast-msg">${message}</span>
            </div>
        `;
        document.body.appendChild(toast);
        setTimeout(() => toast.classList.add('show'), 100);
        setTimeout(() => {
            toast.classList.remove('show');
            setTimeout(() => toast.remove(), 500);
        }, 3000);
    };

    // --- CHART LOGIC ---
    const ctx = document.getElementById('usageChart').getContext('2d');
    
    // Gradient for the chart
    const gradient = ctx.createLinearGradient(0, 0, 0, 140);
    gradient.addColorStop(0, 'rgba(236, 72, 153, 0.4)');
    gradient.addColorStop(0.5, 'rgba(168, 85, 247, 0.1)');
    gradient.addColorStop(1, 'rgba(168, 85, 247, 0)');

    // Mock data for the chart
    const data = {
        labels: Array.from({length: 24}, (_, i) => `${i}:00`),
        datasets: [{
            data: [100, 150, 400, 800, 1100, 1200, 900, 600, 1200, 1400, 1000, 800, 1200, 1500, 1800, 2000, 1700, 1400, 1600, 1300, 1100, 900, 700, 500],
            borderColor: '#ec4899',
            borderWidth: 2,
            backgroundColor: gradient,
            fill: true,
            tension: 0.4,
            pointRadius: (context) => {
                 const index = context.dataIndex;
                 return [4, 8, 14, 18, 22].includes(index) ? 4 : 0;
            },
            pointBackgroundColor: '#ec4899',
            pointBorderColor: '#fff',
            pointBorderWidth: 2,
        }]
    };

    const options = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: { display: false },
            tooltip: { enabled: true }
        },
        scales: {
            x: { display: false },
            y: { 
                display: true,
                grid: {
                    color: 'rgba(255, 255, 255, 0.05)',
                    drawBorder: false,
                },
                ticks: {
                    color: 'rgba(255, 255, 255, 0.3)',
                    font: { size: 10 },
                    stepSize: 500,
                    callback: (value) => value === 0 ? '0' : value / 1000 + 'k'
                }
            }
        }
    };

    const usageChart = new Chart(ctx, {
        type: 'line',
        data: data,
        options: options
    });

    // --- LIVE DATA FETCHING ---
    const updateLiveData = async () => {
        try {
            const resp = await fetch('/usage_data.json');
            if (resp.ok) {
                const liveData = await resp.json();
                
                // Update quota ring if possible
                const livePct = Math.min(100, Math.floor((liveData.tokens / 25600000) * 100)); // Normalized
                pctLabel.textContent = `${livePct}%`;
                const offset = 282.7 - (282.7 * livePct / 100);
                ring.style.strokeDashoffset = offset;
                
                // Update usage text
                const usageValue = document.querySelector('.usage-value');
                if (usageValue) {
                    usageValue.textContent = `${(liveData.tokens / 1000).toLocaleString()} / 25,600 $GRAV`;
                }

                // Update chart
                const newData = liveData.tokens / 10000; // Scaled for chart
                usageChart.data.datasets[0].data.shift();
                usageChart.data.datasets[0].data.push(newData);
                usageChart.update('none');
                
                // Update analytics strongest strong
                document.querySelector('.analytics-card .total Strong').textContent = `${(liveData.tokens / 1000000).toFixed(1)}M $GRAV`;
            }
        } catch (e) {
            console.error("Live data fetch failed:", e);
        }
    };

    // Poll every 3 seconds for live 'antigrav' data
    setInterval(updateLiveData, 3000);
    updateLiveData(); // Initial fetch


    // --- QUOTA RING ANIMATION ---
    const ring = document.querySelector('.ring-progress');
    const pctLabel = document.querySelector('.pct');
    let currentPct = 0;
    const targetPct = 68;

    const animateQuota = () => {
        if (currentPct < targetPct) {
            currentPct++;
            pctLabel.textContent = `${currentPct}%`;
            const offset = 282.7 - (282.7 * currentPct / 100);
            ring.style.strokeDashoffset = offset;
            requestAnimationFrame(animateQuota);
        }
    };
    setTimeout(animateQuota, 500);

    // --- INTERACTIVE BUTTONS ---
    const buttons = document.querySelectorAll('.btn-micro');
    buttons.forEach(btn => {
        btn.addEventListener('click', () => {
            const originalText = btn.textContent;
            btn.disabled = true;
            btn.innerHTML = `<span class="loader-s"></span> Processing...`;
            
            createToast(`Initiating ${originalText}...`, 'info');

            setTimeout(() => {
                btn.disabled = false;
                btn.textContent = originalText;
                createToast(`${originalText} Complete`, 'success');
                
                // Update cache progress bar randomly
                if(originalText.includes('Clear')) {
                    document.querySelector('.p-fill').style.width = '10%';
                    document.querySelector('.p-label').textContent = 'Cache Usage: 1.0 GB / 10 GB';
                }
            }, 2000);
        });
    });

    // Interactivity for Toggle
    const toggle = document.querySelector('input[type="checkbox"]');
    const activeText = document.querySelector('.active-text');
    
    toggle.addEventListener('change', () => {
        if (toggle.checked) {
            activeText.textContent = 'Active';
            activeText.style.color = '#00f0ff';
            createToast('Hands-Free Protocol Activated', 'success');
            document.querySelector('.status-pill').textContent = 'ON';
            document.querySelector('.status-pill').style.opacity = '1';
        } else {
            activeText.textContent = 'Inactive';
            activeText.style.color = 'rgba(255, 255, 255, 0.5)';
            createToast('Hands-Free Protocol Suspended', 'info');
            document.querySelector('.status-pill').textContent = 'OFF';
            document.querySelector('.status-pill').style.opacity = '0.5';
        }
    });

    // Sidebar interactivity
    document.querySelectorAll('.sidebar-icon').forEach(icon => {
        icon.addEventListener('click', () => {
            document.querySelector('.sidebar-icon.active').classList.remove('active');
            icon.classList.add('active');
            createToast(`Navigating to ${icon.textContent} Module`, 'info');
        });
    });
});
