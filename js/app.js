/* =========================================================================
   DRM4 Survey - App Logic (v3 — paginated cards + emotion colors)
   ========================================================================= */

(function () {
  'use strict';

  var MIN_ACTIVITIES = 2;
  var MAX_ACTIVITIES = 5;
  var SUBMIT_TIMEOUT_MS = 15000;

  var TIME_OPTIONS = [
    '교과시간', '점심시간', '학교방과후시간', '동아리시간', '상담시간',
    '학원시간', '아침시간(등교 전)', '오전(주말/휴일)', '오후(주말/휴일)',
    '저녁시간', '야간/취침 전', '귀가후시간', '기타'
  ];

  var SUBJECT_OPTIONS = [
    '국어', '수학', '영어', '사회/역사', '과학',
    '음악', '미술', '체육', '정보', '한국사',
    '제2외국어', '진로선택과목', '기타과목'
  ];

  var COMPANION_OPTIONS = [
    '혼자서', '교사와 함께', '친구와 함께', '선후배와 함께', '가족과 함께',
    '교사이외의 성인(학원강사포함)', '이웃/지인과 함께', '온라인 친구와 함께',
    'AI와 함께', '기타'
  ];

  var LOCATION_OPTIONS = [
    '교실', '도서실', '운동장/체육관', '학원', '집', '기숙사',
    '카페/식당', '공원/야외', '종교시설(교회/성당/절 등)',
    '문화시설(영화관/공연장 등)', '교통수단(버스/지하철 등)',
    '스마트기기(컴퓨터포함)', '기타'
  ];

  var EMOTIONS = [
    { group: 'positive', label: '긍정 정서', icon: '😊', color: 'positive', items: [
      { key: 'emo_joyful', label: '즐거운' },
      { key: 'emo_happy', label: '행복한' },
      { key: 'emo_comfortable', label: '편안한' }
    ]},
    { group: 'negative', label: '부정 정서', icon: '😞', color: 'negative', items: [
      { key: 'emo_annoyed', label: '짜증나는' },
      { key: 'emo_negative', label: '부정적인' },
      { key: 'emo_lethargic', label: '무기력한' }
    ]},
    { group: 'meaning', label: '의미·보람', icon: '✨', color: 'meaning', items: [
      { key: 'emo_meaning', label: '의미' },
      { key: 'emo_rewarding', label: '보람' }
    ]}
  ];

  var POSITIVE_EXAMPLE = {
    time: '상담시간', activity: '진로 상담 시간에 선생님과 미래 희망 및 전공 탐색에 대해 이야기했다.',
    companion: '교사와 함께', location: '기타',
    reason: '막연했던 미래에 대한 고민이 조금씩 정리되는 느낌이었다.'
  };
  var NEGATIVE_EXAMPLE = {
    time: '교과시간(수학)', activity: '수학 시간에 어려운 미적분 문제를 풀었는데 전혀 이해가 되지 않았다.',
    companion: '교사와 함께', location: '교실',
    reason: '내용이 너무 어려워서 수업 내내 뒤처지는 기분이었다.'
  };

  var PLACEHOLDERS = {
    positive: {
      activity: '예: 진로 탐색 수업에서 관심 있는 직업군에 대해 조사 발표를 했다.',
      reason: '예: 막연했던 미래에 대한 고민이 조금씩 정리되는 느낌이었다.'
    },
    negative: {
      activity: '예: 교육과정 과목선택 설명회에 참석했지만 정보가 너무 많아서 혼란스러웠다.',
      reason: '예: 내용이 너무 어려워서 수업 내내 뒤처지는 기분이었다.'
    }
  };

  // ── State ──
  var positiveActivities = [];
  var negativeActivities = [];
  var positiveIdCounter = 0;
  var negativeIdCounter = 0;
  var positiveFormData = {};
  var negativeFormData = {};
  var positiveIdx = 0;  // current visible card index
  var negativeIdx = 0;
  var isSubmitting = false;
  var isSubmitted = false;
  var lastPayload = null;
  var surveyStarted = false;

  var $id = function(id) { return document.getElementById(id); };
  var pages = ['pageIntro', 'pagePositive', 'pageNegative', 'pageDemo', 'completionScreen'];

  window.addEventListener('beforeunload', function(e) {
    if (surveyStarted && !isSubmitted) { e.preventDefault(); e.returnValue = ''; }
  });

  document.addEventListener('DOMContentLoaded', function() {
    $id('phoneNumber').addEventListener('input', formatPhoneNumber);

    $id('startSurveyBtn').addEventListener('click', function() {
      var phone = $id('phoneNumber').value.trim();
      if (!phone || phone.replace(/-/g, '').length < 10) {
        showToast('⚠️ 핸드폰 번호를 정확히 입력해 주세요.');
        $id('phoneNumber').classList.add('field-error');
        $id('phoneNumber').focus();
        return;
      }
      $id('phoneNumber').classList.remove('field-error');
      surveyStarted = true;
      navigateTo('pagePositive');
    });

    $id('phoneNumber').addEventListener('focus', function() { this.classList.remove('field-error'); });

    // Positive nav
    $id('backToIntroBtn').addEventListener('click', function() { navigateTo('pageIntro'); });
    $id('positivePrevBtn').addEventListener('click', function() { saveCurrentCard('positive'); moveCard('positive', -1); });
    $id('positiveNextBtn').addEventListener('click', function() { saveCurrentCard('positive'); moveCard('positive', 1); });
    $id('addPositiveBtn').addEventListener('click', function() { addActivity('positive'); });
    $id('toNegativeBtn').addEventListener('click', function() {
      saveCurrentCard('positive');
      if (positiveActivities.length < MIN_ACTIVITIES) {
        showToast('⚠️ 긍정 활동을 최소 ' + MIN_ACTIVITIES + '개 입력해 주세요. (현재 ' + positiveActivities.length + '개)');
        return;
      }
      if (!validateAllActivities('positive')) return;
      navigateTo('pageNegative');
    });

    // Negative nav
    $id('backToPositiveBtn').addEventListener('click', function() { saveCurrentCard('negative'); navigateTo('pagePositive'); });
    $id('negativePrevBtn').addEventListener('click', function() { saveCurrentCard('negative'); moveCard('negative', -1); });
    $id('negativeNextBtn').addEventListener('click', function() { saveCurrentCard('negative'); moveCard('negative', 1); });
    $id('addNegativeBtn').addEventListener('click', function() { addActivity('negative'); });
    $id('toDemoBtn').addEventListener('click', function() {
      saveCurrentCard('negative');
      if (negativeActivities.length < MIN_ACTIVITIES) {
        showToast('⚠️ 부정 활동을 최소 ' + MIN_ACTIVITIES + '개 입력해 주세요. (현재 ' + negativeActivities.length + '개)');
        return;
      }
      if (!validateAllActivities('negative')) return;
      navigateTo('pageDemo');
    });
    $id('submitFromNegativeBtn').addEventListener('click', function() {
      saveCurrentCard('negative');
      if (negativeActivities.length < MIN_ACTIVITIES) {
        showToast('⚠️ 부정 활동을 최소 ' + MIN_ACTIVITIES + '개 입력해 주세요. (현재 ' + negativeActivities.length + '개)');
        return;
      }
      if (!validateAllActivities('negative')) return;
      handleComplete(true);
    });

    // Demo nav
    $id('backToNegativeBtn').addEventListener('click', function() { navigateTo('pageNegative'); });
    $id('completeBtn').addEventListener('click', function() { handleComplete(false); });

    // Init with examples
    addActivity('positive', POSITIVE_EXAMPLE);
    addActivity('negative', NEGATIVE_EXAMPLE);
  });

  // ── Navigation ──
  function navigateTo(pageId) {
    if (isSubmitted && pageId !== 'completionScreen') return;
    pages.forEach(function(id) { var el = $id(id); if (el) el.classList.remove('active'); });
    var target = $id(pageId);
    if (target) target.classList.add('active');
    updateProgressBar(pageId);
    var pb = $id('progressBar');
    if (pageId === 'completionScreen') pb.classList.add('hide');
    else pb.classList.remove('hide');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateProgressBar(pageId) {
    var stepMap = { 'pageIntro': 1, 'pagePositive': 2, 'pageNegative': 3, 'pageDemo': 4, 'completionScreen': 5 };
    var current = stepMap[pageId] || 1;
    document.querySelectorAll('.progress-step').forEach(function(step) {
      step.classList.remove('active', 'completed');
      var sd = step.dataset.step;
      if (!sd) return;
      if (sd.includes('-')) {
        var from = parseInt(sd.split('-')[0]);
        var line = step.querySelector('.progress-step__line');
        if (line) { if (from < current) line.classList.add('completed'); else line.classList.remove('completed'); }
        return;
      }
      var n = parseInt(sd);
      if (n === current) step.classList.add('active');
      else if (n < current) step.classList.add('completed');
    });
  }

  // ── Activity Management (Paginated) ──
  function addActivity(type, prefill) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    if (list.length >= MAX_ACTIVITIES) { showToast('⚠️ 최대 ' + MAX_ACTIVITIES + '개까지 입력할 수 있습니다.'); return; }

    // Save current card before adding new one
    if (list.length > 0) saveCurrentCard(type);

    var id = type === 'positive' ? ++positiveIdCounter : ++negativeIdCounter;
    list.push({ id: id });

    // Store prefill data
    if (prefill) {
      var fd = type === 'positive' ? positiveFormData : negativeFormData;
      fd[id] = {
        time: prefill.time || '', companion: prefill.companion || '', location: prefill.location || '',
        activity: prefill.activity || '', reason: prefill.reason || '',
        time_etc: '', companion_etc: '', location_etc: ''
      };
    }

    // Navigate to the new card
    setCurrentIdx(type, list.length - 1);
    renderCurrentCard(type);
    updateNavBar(type);
    updateAddButton(type);
  }

  function removeActivity(type, id) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    if (list.length <= 1) { showToast('⚠️ 최소 1개의 활동은 유지해야 합니다.'); return; }
    var idx = list.findIndex(function(a) { return a.id === id; });
    if (idx === -1) return;
    list.splice(idx, 1);
    var fd = type === 'positive' ? positiveFormData : negativeFormData;
    delete fd[id];
    var curIdx = getCurrentIdx(type);
    if (curIdx >= list.length) setCurrentIdx(type, list.length - 1);
    renderCurrentCard(type);
    updateNavBar(type);
    updateAddButton(type);
  }

  function getCurrentIdx(type) { return type === 'positive' ? positiveIdx : negativeIdx; }
  function setCurrentIdx(type, v) { if (type === 'positive') positiveIdx = v; else negativeIdx = v; }

  function moveCard(type, dir) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var curIdx = getCurrentIdx(type);
    var newIdx = curIdx + dir;
    if (newIdx < 0 || newIdx >= list.length) return;
    setCurrentIdx(type, newIdx);
    renderCurrentCard(type);
    updateNavBar(type);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function updateNavBar(type) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var curIdx = getCurrentIdx(type);
    var prefix = type === 'positive' ? 'positive' : 'negative';
    $id(prefix + 'PrevBtn').disabled = curIdx <= 0;
    $id(prefix + 'NextBtn').disabled = curIdx >= list.length - 1;
    $id(prefix + 'ProgressText').textContent = (curIdx + 1) + ' / ' + list.length;
  }

  function updateAddButton(type) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var btn = $id(type === 'positive' ? 'addPositiveBtn' : 'addNegativeBtn');
    if (btn) btn.disabled = list.length >= MAX_ACTIVITIES;
  }

  // ── Save / Restore Card Data ──
  function saveCurrentCard(type) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var curIdx = getCurrentIdx(type);
    if (curIdx >= list.length) return;
    var id = list[curIdx].id;
    var fd = type === 'positive' ? positiveFormData : negativeFormData;
    var data = {};
    var prefix = type + '_';

    ['time', 'companion', 'location'].forEach(function(f) {
      var sel = document.getElementById(prefix + f + '_' + id);
      var etc = document.getElementById(prefix + f + '_' + id + '_etc');
      data[f] = sel ? sel.value : '';
      data[f + '_etc'] = (etc && etc.value) ? etc.value : '';
    });

    if (data.time === '교과시간') {
      var subSel = document.getElementById(prefix + 'time_' + id + '_subject');
      data.time_subject = subSel ? subSel.value : '';
    }

    data.activity = (document.getElementById(prefix + 'activity_' + id) || {}).value || '';
    data.reason = (document.getElementById(prefix + 'reason_' + id) || {}).value || '';

    EMOTIONS.forEach(function(g) {
      g.items.forEach(function(emo) {
        var checked = document.querySelector('input[name="' + prefix + emo.key + '_' + id + '"]:checked');
        data[emo.key] = checked ? checked.value : '';
      });
    });

    fd[id] = data;
  }

  function restoreCardData(type, id) {
    var fd = type === 'positive' ? positiveFormData : negativeFormData;
    var data = fd[id];
    if (!data) return;
    var prefix = type + '_';

    ['time', 'companion', 'location'].forEach(function(f) {
      var sel = document.getElementById(prefix + f + '_' + id);
      var etc = document.getElementById(prefix + f + '_' + id + '_etc');
      if (sel && data[f]) {
        sel.value = data[f];
        if (data[f] === '기타' && etc) { etc.style.display = 'block'; etc.value = data[f + '_etc'] || ''; }
      }
    });

    if (data.time === '교과시간' || (data.time_subject && data.time_subject !== '')) {
      var timeSel = document.getElementById(prefix + 'time_' + id);
      if (timeSel) {
        // If this was originally a 교과시간(과목) style
        if (timeSel.value === '' && data.time) timeSel.value = data.time;
        var subEl = document.getElementById(prefix + 'time_' + id + '_subject');
        if (subEl) { subEl.style.display = 'block'; if (data.time_subject) subEl.value = data.time_subject; }
      }
    }

    var actEl = document.getElementById(prefix + 'activity_' + id);
    if (actEl && data.activity) actEl.value = data.activity;
    var reasonEl = document.getElementById(prefix + 'reason_' + id);
    if (reasonEl && data.reason) reasonEl.value = data.reason;

    EMOTIONS.forEach(function(g) {
      g.items.forEach(function(emo) {
        if (data[emo.key]) {
          var radio = document.querySelector('input[name="' + prefix + emo.key + '_' + id + '"][value="' + data[emo.key] + '"]');
          if (radio) radio.checked = true;
        }
      });
    });
  }

  // ── Render Single Card ──
  function renderCurrentCard(type) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var curIdx = getCurrentIdx(type);
    var container = $id(type === 'positive' ? 'positiveList' : 'negativeList');
    container.innerHTML = '';

    if (curIdx >= list.length) return;
    var a = list[curIdx];
    var id = a.id;
    var num = curIdx + 1;
    var ph = PLACEHOLDERS[type];
    var fd = (type === 'positive' ? positiveFormData : negativeFormData)[id] || {};
    var isExample = (num === 1 && list.length >= 1 && !!(fd.activity || fd.time));

    var card = document.createElement('div');
    card.className = 'activity-card activity-card--' + type;
    card.dataset.id = type + '-' + id;

    card.innerHTML =
      '<div class="activity-card__header">' +
        '<div class="activity-card__number">' +
          '<div class="activity-card__number-badge">' + num + '</div>' +
          '<span class="activity-card__number-label">활동 ' + num + '</span>' +
          (isExample ? '<span style="font-size:0.7rem; color:var(--text-muted); margin-left:0.3rem;">(예시)</span>' : '') +
        '</div>' +
        '<button class="activity-card__delete" type="button" title="삭제">✕</button>' +
      '</div>' +
      '<div class="activity-card__grid">' +
        '<div class="form-group">' +
          '<label class="form-label">⏰ 시간</label>' +
          buildSelect(type + '_time_' + id, TIME_OPTIONS, fd.time || null) +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label">👥 누구(관계)</label>' +
          buildSelect(type + '_companion_' + id, COMPANION_OPTIONS, fd.companion || null) +
        '</div>' +
        '<div class="form-group">' +
          '<label class="form-label">📍 어디서</label>' +
          buildSelect(type + '_location_' + id, LOCATION_OPTIONS, fd.location || null) +
        '</div>' +
        '<div class="form-group" style="grid-column: 1 / -1;">' +
          '<label class="form-label">📝 활동내용 (무엇을 했나요?)</label>' +
          '<textarea class="form-textarea" id="' + type + '_activity_' + id + '" placeholder="' + ph.activity + '" rows="3">' + (fd.activity || '') + '</textarea>' +
        '</div>' +
      '</div>' +
      // ── Emotion section with colored blocks ──
      '<div class="emotion-section" id="' + type + '_emotions_' + id + '">' +
        '<div class="likert-hint"><span>1 = 전혀 아니다</span><span>7 = 매우 그렇다</span></div>' +
        EMOTIONS.map(function(group) {
          return '<div class="emotion-group emotion-group--' + group.color + '">' +
            '<div class="emotion-group__title emotion-group__title--' + group.color + '">' + group.icon + ' ' + group.label + '</div>' +
            group.items.map(function(emo) {
              return '<div class="likert-item">' +
                '<span class="likert-item__label">' + emo.label + '</span>' +
                '<div class="likert-scale-wrap">' +
                  '<span class="likert-endpoint">전혀<br>아님</span>' +
                  '<div class="likert-scale">' +
                  [1,2,3,4,5,6,7].map(function(v) {
                    return '<label class="likert-radio"><input type="radio" name="' + type + '_' + emo.key + '_' + id + '" value="' + v + '"><span>' + v + '</span></label>';
                  }).join('') +
                  '</div>' +
                  '<span class="likert-endpoint">매우<br>그러함</span>' +
                '</div></div>';
            }).join('') +
          '</div>';
        }).join('') +
      '</div>' +
      '<div class="form-group" style="margin-top: 0.8rem;">' +
        '<label class="form-label">💬 그렇게 느낀 이유</label>' +
        '<textarea class="form-textarea" id="' + type + '_reason_' + id + '" placeholder="' + ph.reason + '" rows="2">' + (fd.reason || '') + '</textarea>' +
      '</div>';

    container.appendChild(card);

    // Bind handlers
    bindSelectHandlers(card, type, id);
    card.querySelector('.activity-card__delete').addEventListener('click', function() { removeActivity(type, id); });

    // Auto-clear field-error
    card.addEventListener('change', function(e) {
      if (e.target.closest('.form-group')) {
        e.target.closest('.form-group').querySelectorAll('.field-error').forEach(function(el) { el.classList.remove('field-error'); });
      }
      var emGroup = $id(type + '_emotions_' + id);
      if (emGroup && e.target.type === 'radio') emGroup.classList.remove('field-error');
    });
    card.addEventListener('input', function(e) { if (e.target.classList.contains('field-error')) e.target.classList.remove('field-error'); });

    // Restore saved data (for emotions)
    restoreCardData(type, id);
  }

  function bindSelectHandlers(card, type, id) {
    card.querySelectorAll('select.form-select').forEach(function(sel) {
      sel.addEventListener('change', function() {
        sel.classList.remove('field-error');
        var etcEl = document.getElementById(sel.id + '_etc');
        if (etcEl) etcEl.style.display = sel.value === '기타' ? 'block' : 'none';
        if (sel.id.indexOf('_time_') !== -1) {
          var subEl = document.getElementById(sel.id + '_subject');
          if (subEl) subEl.style.display = sel.value === '교과시간' ? 'block' : 'none';
        }
      });
    });
  }

  function buildSelect(name, options, selectedValue) {
    var isTimeField = name.indexOf('_time_') !== -1;
    var opts = options.map(function(opt) {
      var selected = opt === selectedValue ? 'selected' : '';
      if (!selected && isTimeField && selectedValue && selectedValue.indexOf('교과시간(') === 0 && opt === '교과시간') selected = 'selected';
      return '<option value="' + escapeHtml(opt) + '" ' + selected + '>' + escapeHtml(opt) + '</option>';
    }).join('');

    var html = '<select class="form-select" id="' + name + '">' +
      '<option value="">선택</option>' + opts + '</select>' +
      '<input type="text" class="form-input" id="' + name + '_etc" placeholder="직접 입력해 주세요" style="display:' + (selectedValue === '기타' ? 'block' : 'none') + '; margin-top:0.4rem; font-size:0.85rem;" />';

    if (isTimeField) {
      var prefillSubject = '';
      var showSubject = false;
      if (selectedValue && selectedValue.indexOf('교과시간(') === 0) {
        prefillSubject = selectedValue.replace('교과시간(', '').replace(')', '');
        showSubject = true;
      } else if (selectedValue === '교과시간') showSubject = true;
      var subOpts = SUBJECT_OPTIONS.map(function(s) {
        var sel = s === prefillSubject ? 'selected' : '';
        return '<option value="' + escapeHtml(s) + '" ' + sel + '>' + escapeHtml(s) + '</option>';
      }).join('');
      html += '<select class="form-select" id="' + name + '_subject" style="display:' + (showSubject ? 'block' : 'none') + '; margin-top:0.4rem; font-size:0.85rem;">' +
        '<option value="">과목 선택</option>' + subOpts + '</select>';
    }
    return html;
  }

  function escapeHtml(str) {
    var div = document.createElement('div');
    div.appendChild(document.createTextNode(str));
    return div.innerHTML;
  }

  // ── Validation ──
  function validateAllActivities(type) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var fd = type === 'positive' ? positiveFormData : negativeFormData;

    for (var i = 0; i < list.length; i++) {
      var id = list[i].id;
      var d = fd[id] || {};

      if (!d.time) {
        setCurrentIdx(type, i); renderCurrentCard(type); updateNavBar(type);
        showToast('⚠️ 활동 ' + (i + 1) + '의 시간을 선택해 주세요.');
        return false;
      }
      if (d.time === '교과시간' && !d.time_subject) {
        setCurrentIdx(type, i); renderCurrentCard(type); updateNavBar(type);
        showToast('⚠️ 활동 ' + (i + 1) + '의 교과시간 과목을 선택해 주세요.');
        return false;
      }
      if (!d.activity || !d.activity.trim()) {
        setCurrentIdx(type, i); renderCurrentCard(type); updateNavBar(type);
        showToast('⚠️ 활동 ' + (i + 1) + '의 활동내용을 입력해 주세요.');
        return false;
      }

      var missingEmotions = [];
      EMOTIONS.forEach(function(g) {
        g.items.forEach(function(emo) {
          if (!d[emo.key]) missingEmotions.push(emo.label);
        });
      });
      if (missingEmotions.length > 0) {
        setCurrentIdx(type, i); renderCurrentCard(type); updateNavBar(type);
        showToast('⚠️ 활동 ' + (i + 1) + '의 정서를 모두 응답해 주세요. (미응답: ' + missingEmotions.join(', ') + ')');
        return false;
      }
    }
    return true;
  }

  // ── Data Collection ──
  function collectActivityData(type) {
    var list = type === 'positive' ? positiveActivities : negativeActivities;
    var fd = type === 'positive' ? positiveFormData : negativeFormData;
    return list.map(function(a, idx) {
      var d = fd[a.id] || {};
      function getVal(f) {
        if (d[f] === '기타' && d[f + '_etc']) return '기타: ' + d[f + '_etc'];
        if (f === 'time' && d[f] === '교과시간') {
          if (d.time_subject) return '교과시간(' + d.time_subject + ')';
          return '교과시간';
        }
        return d[f] || '';
      }
      var data = {
        activityNum: idx + 1, time: getVal('time'), activity: d.activity || '',
        companion: getVal('companion'), location: getVal('location'), reason: d.reason || ''
      };
      EMOTIONS.forEach(function(g) {
        g.items.forEach(function(emo) { data[emo.key] = d[emo.key] ? parseInt(d[emo.key]) : ''; });
      });
      return data;
    });
  }

  // ── Submit ──
  function handleComplete(skipDemo) {
    if (isSubmitting || isSubmitted) return;
    var gender = '', schoolLocation = '', schoolType = '', careerDecision = '';
    if (!skipDemo) {
      var genderEl = document.querySelector('input[name="gender"]:checked');
      var locEl = $id('schoolLocation');
      var typeEl = $id('schoolType');
      var careerEl = document.querySelector('input[name="careerDecision"]:checked');
      gender = genderEl ? genderEl.value : '';
      schoolLocation = locEl ? locEl.value : '';
      schoolType = typeEl ? typeEl.value : '';
      careerDecision = careerEl ? careerEl.value : '';
      if (!gender) { showToast('⚠️ 성별을 선택해 주세요.'); return; }
      if (!schoolLocation) { showToast('⚠️ 학교 소재지를 선택해 주세요.'); return; }
      if (!schoolType) { showToast('⚠️ 학교 유형을 선택해 주세요.'); return; }
      if (!careerDecision) { showToast('⚠️ 진로 결정 여부를 선택해 주세요.'); return; }
    }
    setSubmitButtonsState(true);
    navigateTo('completionScreen');
    var payload = {
      phoneNumber: $id('phoneNumber').value.trim(),
      positiveActivities: collectActivityData('positive'),
      negativeActivities: collectActivityData('negative'),
      demographics: { gender: gender, schoolLocation: schoolLocation, schoolType: schoolType, careerDecision: careerDecision }
    };
    lastPayload = payload;
    submitData(payload);
  }

  function submitData(payload) {
    isSubmitting = true;
    var statusEl = $id('submitStatus');
    statusEl.className = 'submit-status';
    statusEl.innerHTML = '<div class="submit-status__spinner"></div><span class="submit-status__text">응답을 제출하고 있습니다...</span>';
    var controller = new AbortController();
    var timeoutId = setTimeout(function() { controller.abort(); }, SUBMIT_TIMEOUT_MS);

    fetch(APP_CONFIG.GAS_URL, {
      method: 'POST', mode: 'no-cors',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload), signal: controller.signal
    }).then(function() {
      clearTimeout(timeoutId); isSubmitting = false; isSubmitted = true;
      statusEl.className = 'submit-status submit-status--success';
      statusEl.innerHTML = '<span style="font-size:1.2rem;">✅</span><span class="submit-status__text">응답이 성공적으로 제출되었습니다. 감사합니다!</span>';
    }).catch(function(err) {
      clearTimeout(timeoutId); isSubmitting = false;
      var isTimeout = err.name === 'AbortError';
      statusEl.className = 'submit-status submit-status--error';
      statusEl.innerHTML = '<span style="font-size:1.2rem;">❌</span><span class="submit-status__text">' +
        (isTimeout ? '제출 시간이 초과되었습니다.' : '제출 중 오류가 발생했습니다.') + '</span>';
      var retryBtn = document.createElement('button');
      retryBtn.className = 'btn-retry'; retryBtn.textContent = '🔄 다시 시도';
      retryBtn.addEventListener('click', function() { if (lastPayload) submitData(lastPayload); });
      statusEl.appendChild(document.createElement('br')); statusEl.appendChild(retryBtn);
    });
  }

  function setSubmitButtonsState(disabled) {
    [$id('submitFromNegativeBtn'), $id('completeBtn')].forEach(function(btn) {
      if (btn) { btn.disabled = disabled; if (disabled) btn.classList.add('is-loading'); else btn.classList.remove('is-loading'); }
    });
  }

  // ── Helpers ──
  function formatPhoneNumber(e) {
    var val = e.target.value.replace(/[^0-9]/g, '');
    if (val.length > 11) val = val.slice(0, 11);
    if (val.length > 7) val = val.slice(0, 3) + '-' + val.slice(3, 7) + '-' + val.slice(7);
    else if (val.length > 3) val = val.slice(0, 3) + '-' + val.slice(3);
    e.target.value = val;
  }

  var toastTimer;
  function showToast(msg) {
    var toast = $id('toast');
    toast.textContent = msg;
    toast.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function() { toast.classList.remove('show'); }, 3500);
  }

})();
