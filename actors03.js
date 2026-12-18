'use strict';
// 03 定稿上的图层轮廓，单位为原图像素。角色的位移、命中和倒地仍由战斗时钟驱动。
// 关节处被挡住的部分用色块补绘，武器端点随持械手一起转动。
const actors03 = (() => {
  const src = new Image();
  src.src = getComputedStyle(document.documentElement).getPropertyValue('--master').match(/url\(["']?([^"')]+)/)[1];
  const {ink,night,gold,paper,red,wine,slate} = pigment;
  const paths = new Map();
  const path = d => {
    if (!paths.has(d)) paths.set(d,new Path2D(d));
    return paths.get(d);
  };
  const parts = {
    0: { base:[802,766], waist:[798,685], shoulder:[837,666], hand:[917,665], tip:[1031,615], head:[850,642],
      rear:'M811 684L778 686 731 695 703 709 710 717 696 730 683 743 678 741 659 762 659 770 703 769 704 758 698 753 718 730 727 736 747 730 755 742 785 724 817 714Z',
      front:'M793 683L872 685 901 699 893 705 905 726 907 733 924 741 929 754 879 756 881 740 868 729 842 729 832 720 812 715 787 716Z',
      coat:'M797 633L773 648 753 648 758 653 743 661 737 657 735 666 721 670 718 682 742 686 755 696 778 710 798 695 810 706 834 688 857 678 848 649 824 635Z',
      scarf:'M839 644L816 626 794 622 751 595Q708 585 662 619Q685 617 676 631L663 637 671 639 661 667 684 649 712 652Q715 624 740 617L761 629 758 636 737 635 761 652 774 644 803 647 817 658Z',
      hair:'M847 649L815 631 822 618 810 624 792 623 800 611 786 619 781 606 769 603 782 597 759 593 776 587 766 575 797 582 782 554 808 565 801 554 828 567 824 550 843 563 849 582 865 576 876 587 889 584 885 592Q904 596 895 613L907 612 900 619 905 632 892 626 892 638 882 654 863 669Z',
      arm:'M806 668L819 656Q836 642 853 651L865 657 882 658 894 653 906 653 911 649 924 654 969 640 1014 627 1036 614 1024 636 1005 647 966 660 921 674 914 681 908 676 891 682 880 679 868 676 843 689 826 683 821 675Z' },
    1: { base:[696,634], waist:[719,553], shoulder:[728,515], hand:[670,512], tip:[634,486], head:[722,488],
      rear:'M686 543L711 555 685 594 667 615 650 612 646 632 631 635 631 619 642 602 656 579Z',
      front:'M713 548L736 545 767 566 757 580Q757 596 739 590L720 594 722 577Z',
      coat:'M725 482L740 486 759 498 748 514 763 523 754 546 743 543 766 570 758 577 746 567 726 576 719 585 684 580 667 577 656 585 638 578 644 572 631 569 631 535 649 530 636 524 650 513 699 506Z',
      hair:'M707 483L711 470 689 477 699 463 687 470 666 465Q640 467 649 442L657 458 680 451Q644 441 655 418Q669 394 700 404Q723 397 724 426L740 422 736 429 749 431 759 444 769 448 763 454 770 476 763 465 761 490 756 497 754 479 741 492 728 496Z',
      arm:'M753 501L746 525 728 540 704 523 670 520 657 510 662 505 631 489Q661 450 704 479L711 492 695 507 704 505 722 496 740 496Z' },
    2: { base:[867,628], waist:[864,563], shoulder:[852,531], hand:[920,535], tip:[996,468], head:[871,504],
      front:'M858 555L898 539 943 562 962 578 957 588 962 601 969 612 978 623 976 630 930 631 930 622 914 611 893 599 887 585 875 588 850 579Z',
      coat:'M832 472L799 480 779 494 764 514 778 511 765 534 778 529 798 541 772 541 787 553 777 558 805 565 800 553 825 565 822 551 843 563 849 584 858 584 876 576 911 554 923 538 906 519 884 509 876 491Z',
      hair:'M846 494L822 484 810 489 773 486 798 472 781 465 811 463 799 449 824 449 852 464 858 455 868 439 858 422 884 433 877 449 885 462 890 455 906 468 901 444 925 450 915 459 915 477 905 483 916 504 899 510 895 522 872 517Z',
      arm:'M809 525L820 512 837 515 858 531 872 525 883 530 903 527 914 516 924 517 928 502 994 465Q1007 492 991 526L982 519 934 542 913 558 891 568 874 559 840 567 836 554 825 555Z' },
    6: { base:[1139,741], waist:[1172,618], shoulder:[1199,503], hand:[1106,621], tip:[1235,726], head:[1147,497],
      rear:'M1150 605L1253 569 1253 741 1229 739 1216 729 1212 683 1172 674Z',
      front:'M1176 591L1154 688 1131 687 1131 696 1080 718 1074 727 1077 742 1008 741 1018 722 1035 722 1047 701 1057 681 1064 657 1050 662 1063 646 1086 632 1080 614 1116 612 1116 587Z',
      coat:'M1116 479L1084 511 1074 538 1062 540 1058 551 1044 559 1046 590 1056 607 1076 614 1089 604 1116 568 1128 552 1136 565 1115 585 1126 594 1114 613 1150 638 1158 655 1195 634 1220 642 1254 606 1254 485 1229 467 1182 439Z',
      hair:'M1096 521L1081 506 1068 520 1050 535 1066 503 1073 501 1081 486 1063 494 1050 492 1063 482 1067 464Q1043 448 1065 414L1067 434 1079 444 1085 425 1094 422Q1098 398 1114 389L1113 415 1121 420 1142 396 1133 414 1159 396 1154 408 1177 394 1170 410 1199 393 1216 401 1206 410 1248 419 1227 430 1238 442 1254 430 1254 491 1232 485 1203 470 1175 478 1152 496 1149 530 1133 512 1121 518 1103 527Z',
      arm:'M1151 496Q1193 445 1228 481L1238 505 1232 530 1214 556 1205 554 1208 567 1194 572 1197 589 1178 601 1160 613 1188 633 1185 621 1202 644 1217 637 1211 656 1232 666 1247 662 1240 682 1254 701 1231 727 1219 731 1212 744 1201 735 1181 743 1178 727 1150 717 1156 700 1127 673 1106 645 1090 634 1080 620 1060 612 1055 597 1067 577 1084 577 1102 585 1114 600 1117 586 1113 580 1131 566 1137 568 1144 549 1136 528Z' }
  };
  function pose(clip,t) {
    const run = clip==='run' ? Math.sin(2*Math.PI*t/.52) : 0;
    const idle = clip==='idle' ? Math.sin(3.8*t) : 0;
    const fall = clip==='down' ? easePhase(t,0,.45) : 0;
    const recoil = clip==='hurt' ? Math.sin(t*Math.PI/.25) : clip==='break' ? .85 : 0;
    const win = clip==='win' ? easePhase(t,0,.3) : 0;
    let cut=0, forward=0;
    const hit = clip==='attack' ? .29/.66 : clip==='skill' ? .93 : clip==='awaken' ? 1.31 : 0;
    if(hit) {
      const end=clip==='attack'?1:2, lift=hit*(clip==='attack'?.66:.82);
      cut = -1.02*easePhase(t,0,lift)+1.02*easePhase(t,lift,hit)
        +.45*(easePhase(t,hit,hit+.135)-easePhase(t,hit+.17,end));
      forward=easePhase(t,lift,hit)-easePhase(t,hit+.16,end);
    }
    return [run,idle,fall,recoil,win,cut,forward];
  }
  function draw(ctx,id,clip,t,blend,size) {
    const data=parts[id];
    if (!data || !src.naturalWidth) return;
    const curr=pose(clip,t);
    if(blend) pose(blend.clip,blend.t).forEach((old,i)=>curr[i]+=(old-curr[i])*blend.weight);
    const [run,idle,fall,recoil,win,cut,forward]=curr;
    const dir=id===6?-1:1;
    const [ax,ay]=data.base;
    const scale = size * (id===6 ? 1/1.4256 : 1);
    ctx.save();
    ctx.scale(scale*dir,scale);
    ctx.rotate(-dir*fall*1.48);
    ctx.translate(-ax,-ay+fall*28);
    function rotate([x,y],a) { ctx.translate(x,y); ctx.rotate(a); ctx.translate(-x,-y); }
    function print(d) {
      ctx.save();
      ctx.clip(path(d));
      ctx.drawImage(src,631,386,623,390,631,386,623,390);
      ctx.restore();
    }
    function fill(d,c,outline=true) {
      ctx.fillStyle=c; ctx.fill(path(d));
      if(outline){ctx.strokeStyle=ink;ctx.lineWidth=2.5;ctx.stroke(path(d))}
    }
    ctx.lineJoin='round';
    // Support foot and leading knee rotate in opposition.
    for(const key of ['rear','front']){
      ctx.save();
      rotate(data.waist,(key==='rear'?1:-1)*run*.34);
      if(key==='rear' && id===2) {
        fill('M849 535L804 539 762 567 776 584 789 615 770 624 774 632 821 630 823 620 809 580 856 573Z',night);
        fill('M824 540L766 565 781 577 800 564 840 559Z',paper);
        fill('M778 589L815 577 820 596 787 607Z',gold);
      }
      if(key==='front' && id===1){
        fill('M713 549L752 558 766 601 784 613 779 625 746 625 744 615 727 586Z',paper);
        fill('M739 598L761 589 768 609 785 614 785 625 744 625Z',night);
      }
      if(id===6 && key==='rear'){
        fill('M1138 587L1240 551 1273 577 1254 634 1266 667 1218 692 1194 666 1163 679 1123 652Z',ink);
        fill('M1164 632L1239 591 1230 616 1253 608 1243 650 1223 633 1196 644Z',wine,false);
        // Reverse the free calf around the pelvis, keeping its ankle at deck level.
        ctx.translate(2345,0); ctx.scale(-1,1);
        print('M1008 741L1020 724 1036 718 1067 669 1087 653 1107 655 1115 682 1098 694 1085 701 1072 719 1076 741Z');
      }
      if(id===6 && key==='front') {
        fill('M1190 598L1112 598 1063 662 1063 683 1133 695 1133 682 1163 672 1183 647Z',ink);
        fill('M1149 628L1133 659 1146 656 1135 677 1113 678 1091 657 1114 640Z',wine,false);
        fill('M1134 629L1107 658 1098 655 1104 638Z',red,false);
        print('M1050 662L1064 644 1085 630 1105 648 1116 670 1142 670 1133 696 1080 718 1074 727 1077 742 1008 741 1018 722 1035 722 1047 701 1057 681 1064 657Z');
      }
      if(id!==6 && data[key]) print(data[key]);
      ctx.restore();
    }
    const lean=dir*(idle*.013+Math.abs(run)*.045-recoil*.19+cut*.06-win*.08);
    ctx.translate(dir*(forward*7-recoil*5),idle*2-Math.abs(run)*5);
    rotate(data.waist,lean);
    if(id===6) {
      fill('M1192 459L1244 429 1288 444 1274 457 1315 490 1293 487 1318 531 1270 523 1272 562 1243 574 1206 517Z',night);
      fill('M1220 474L1270 496 1278 524 1268 540 1250 575 1180 588 1158 539Z',wine);
      fill('M1250 494L1272 509 1268 526 1256 519 1264 533 1240 550Z',red,false);
      fill('M1140 499L1202 460 1223 493 1156 574 1125 561Z',red);
    }
    if(id===0) fill('M781 665L804 641 836 633 859 661 812 691Z',night);
    print(data.coat);
    if(id===6) {
      fill('M1173 557L1187 532 1227 533 1244 550 1227 575 1201 594 1168 593Z',wine);
      fill('M1176 557L1192 542 1223 540 1213 561 1197 554 1193 571Z',red,false);
      print('M1061 648L1092 629 1105 634 1094 648 1081 647 1070 656Z M1212 575L1254 549 1254 606 1235 625 1203 625 1190 608Z');
    }
    if(data.scarf){
      ctx.save();rotate([820,640],.06*(idle+run)+cut*.09);print(data.scarf);ctx.restore();
    }
    ctx.save();
    rotate(data.head,dir*(idle*.025+cut*.09-recoil*.14-win*.15));
    print(data.hair);
    ctx.restore();
    // The ogre's club is on the near side. Lift from the shoulder, then
    // rotate the club around the fist so its tip swings through the target.
    const angle=id===6 ? forward*.86 : id===1 ? -cut*.55 : cut;
    rotate(data.shoulder, angle+.045*idle+run*.12-dir*win*.57);
    if(id===6) {
      ctx.save();
      ctx.clip(path('M1037 450H1254V609L1136 606 1101 642H1037Z'));
      print(data.arm);ctx.restore();
      rotate(data.hand,forward*1.36);
      fill('M1081 609L1100 599 1153 638 1130 667Z',slate);
      ctx.clip(path('M1080 600L1134 600 1254 635 1254 750 1098 750Z'));
    }
    if(id===0) fill('M821 662L843 647 861 651 849 681 826 682Z',night);
    print(data.arm);
    const matrix = ctx.getTransform();
    ctx.restore();
    const inverse=ctx.getTransform().inverse();
    const local=inverse.multiply(matrix);
    function project([x,y]) {return [local.a*x+local.c*y+local.e,local.b*x+local.d*y+local.f]}
    const [x,y]=project(data.hand), [tx,ty]=project(data.tip);
    const length=Math.hypot(tx-x,ty-y);
    return {x,y,tx,ty,c:(tx-x)/length,s:(ty-y)/length};
  }
  return {draw,src};
})();
