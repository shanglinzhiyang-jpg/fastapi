#!/bin/bash
# bash sbr_batch.sh <headlessDir> <outDir> <spec...>   4つずつ並べて流す（spec は sbr_measure.js と同じ。例：Y2004s1）
HD=$1; OD=$2; shift 2; mkdir -p $OD
printf '%s\n' "$@" | xargs -P4 -I{} sh -c "[ -f $OD/{}.json ] || timeout 900 node sbr_measure.js $HD $OD/{}.json {} >> $OD/log.txt 2>&1"
echo DONE >> $OD/log.txt
