<?php

use App\Http\Controllers\Api\V1\SearchController;
use Illuminate\Support\Facades\Route;

Route::post('/searches', [SearchController::class, 'store'])->name('api.v1.searches.store');
Route::post('/searches/{search}/pages', [SearchController::class, 'storeNextPage'])->name('api.v1.searches.pages.store');
